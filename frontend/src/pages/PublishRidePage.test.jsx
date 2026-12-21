import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { PublishRidePage } from "./PublishRidePage";

vi.mock("../lib/api", () => ({
  api: {
    getFuelConfig: vi.fn(),
    estimateRoute: vi.fn(),
  },
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: "driver-1",
      can_drive: true,
      can_ride: false,
      university: "",
      usual_departure_municipality: "",
    },
  }),
}));

vi.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("../components/RouteMap", () => ({
  RouteMap: ({ geometryGeojson }) => (
    <div data-testid="route-map">{geometryGeojson ? JSON.stringify(geometryGeojson) : "none"}</div>
  ),
}));

vi.mock("../components/LocationAutocomplete", () => ({
  LocationAutocomplete: ({ label, onChange, onSelectLocation }) => (
    <div>
      <span>{label}</span>
      {label === "Departure municipality" && (
        <>
          <button
            type="button"
            onClick={() => onSelectLocation?.({ name: "Rouiba", lat: 36.7383, lon: 3.2808 })}
          >
            Select Rouiba
          </button>
          <button type="button" onClick={() => onChange?.("Cleared")}>
            Clear Departure
          </button>
        </>
      )}
      {label === "Destination campus" && (
        <>
          <button
            type="button"
            onClick={() => onSelectLocation?.({ name: "USTHB", lat: 36.7118, lon: 3.1806 })}
          >
            Select USTHB
          </button>
          <button
            type="button"
            onClick={() => onSelectLocation?.({ name: "Blida", lat: 36.5045, lon: 2.8781 })}
          >
            Select Blida
          </button>
        </>
      )}
    </div>
  ),
}));

function renderPublishPage() {
  return render(
    <MemoryRouter initialEntries={["/publish"]}>
      <I18nProvider>
        <PublishRidePage />
      </I18nProvider>
    </MemoryRouter>
  );
}

describe("PublishRidePage route estimation cancellation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    api.getFuelConfig.mockResolvedValue({
      default_fuel_type: "essence_sans_plomb",
      fuels: {
        essence_sans_plomb: { label: "Essence Sans Plomb" },
        gasoil: { label: "Gasoil" },
      },
    });
  });

  it("aborts stale route estimation and keeps the newest result when responses arrive out of order", async () => {
    const requests = [];
    api.estimateRoute.mockImplementation((payload, opts) => {
      let resolve;
      let reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      requests.push({ payload, signal: opts?.signal, resolve, reject });
      return promise;
    });

    const user = userEvent.setup();
    renderPublishPage();

    await user.click(screen.getByRole("button", { name: "Select Rouiba" }));
    await user.click(screen.getByRole("button", { name: "Select USTHB" }));

    await waitFor(() => {
      expect(requests).toHaveLength(1);
    });
    expect(requests[0].signal?.aborted).toBe(false);
    expect(screen.getByText(/Calculating OSRM road distance/i)).toBeInTheDocument();

    // Change destination while the first estimate is still pending
    await user.click(screen.getByRole("button", { name: "Select Blida" }));

    await waitFor(() => {
      expect(requests).toHaveLength(2);
    });
    expect(requests[0].signal?.aborted).toBe(true);
    expect(requests[1].signal?.aborted).toBe(false);

    // Resolve the newer request first
    await act(async () => {
      requests[1].resolve({
        distance_km: 42.5,
        duration_min: 50,
        suggested_fare_dzd: 350,
        geometry_geojson: {
          type: "LineString",
          coordinates: [
            [3.28, 36.73],
            [2.87, 36.5],
          ],
        },
        disclaimer: "Illustrative estimate",
      });
    });

    expect(await screen.findByText(/42\.5 km/i)).toBeInTheDocument();
    expect(screen.getByText(/350/)).toBeInTheDocument();
    expect(screen.getByTestId("route-map")).toHaveTextContent("[2.87,36.5]");
    expect(screen.queryByText(/Calculating OSRM road distance/i)).not.toBeInTheDocument();

    // Resolve the older, stale request afterwards — UI must NOT revert
    await act(async () => {
      requests[0].resolve({
        distance_km: 12.3,
        duration_min: 15,
        suggested_fare_dzd: 120,
        geometry_geojson: {
          type: "LineString",
          coordinates: [
            [3.28, 36.73],
            [3.18, 36.71],
          ],
        },
        disclaimer: "Stale estimate",
      });
    });

    expect(screen.getByText(/42\.5 km/i)).toBeInTheDocument();
    expect(screen.queryByText(/12\.3 km/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("route-map")).toHaveTextContent("[2.87,36.5]");
  });

  it("clears route estimate and aborts pending request when coordinates are cleared", async () => {
    const requests = [];
    api.estimateRoute.mockImplementation((_payload, opts) => {
      let resolve;
      const promise = new Promise((res) => {
        resolve = res;
      });
      requests.push({ signal: opts?.signal, resolve });
      return promise;
    });

    const user = userEvent.setup();
    renderPublishPage();

    await user.click(screen.getByRole("button", { name: "Select Rouiba" }));
    await user.click(screen.getByRole("button", { name: "Select USTHB" }));

    await waitFor(() => {
      expect(requests).toHaveLength(1);
    });
    expect(requests[0].signal?.aborted).toBe(false);

    await user.click(screen.getByRole("button", { name: "Clear Departure" }));

    expect(requests[0].signal?.aborted).toBe(true);
    expect(screen.queryByText(/Calculating OSRM road distance/i)).not.toBeInTheDocument();

    await act(async () => {
      requests[0].resolve({
        distance_km: 12.3,
        duration_min: 15,
        suggested_fare_dzd: 120,
        geometry_geojson: {
          type: "LineString",
          coordinates: [
            [3.28, 36.73],
            [3.18, 36.71],
          ],
        },
        disclaimer: "Stale estimate",
      });
    });

    expect(screen.queryByText(/12\.3 km/i)).not.toBeInTheDocument();
  });

  it("aborts in-flight route estimation on unmount", async () => {
    let estimateSignal;
    let rejectEstimate;
    api.estimateRoute.mockImplementation((_payload, opts) => {
      estimateSignal = opts?.signal;
      return new Promise((_res, rej) => {
        rejectEstimate = rej;
      });
    });

    const user = userEvent.setup();
    const { unmount } = renderPublishPage();

    await user.click(screen.getByRole("button", { name: "Select Rouiba" }));
    await user.click(screen.getByRole("button", { name: "Select USTHB" }));

    await waitFor(() => {
      expect(estimateSignal).toBeInstanceOf(AbortSignal);
    });
    expect(estimateSignal.aborted).toBe(false);

    unmount();
    expect(estimateSignal.aborted).toBe(true);

    await act(async () => {
      rejectEstimate(Object.assign(new Error("Aborted"), { name: "AbortError" }));
    });
  });
});
