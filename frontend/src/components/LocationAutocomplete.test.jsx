import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { LocationAutocomplete } from "./LocationAutocomplete";

vi.mock("../lib/api", () => ({
  api: {
    searchLocations: vi.fn(),
  },
}));

const PRESET_OPTIONS = [
  {
    name: "USTHB — Bab Ezzouar",
    display_name: "USTHB — Bab Ezzouar (Bab Ezzouar, Alger)",
    lat: 36.7118,
    lon: 3.1806,
    source: "preset_campus",
  },
  {
    name: "Rouiba",
    display_name: "Rouiba, Alger",
    lat: 36.7383,
    lon: 3.2808,
    source: "preset_municipality",
  },
];

function ControlledAutocomplete({ initialValue = "", onSelectLocation = vi.fn(), ...props }) {
  const [value, setValue] = useState(initialValue);
  return (
    <I18nProvider>
      <LocationAutocomplete
        label="Departure municipality"
        value={value}
        onChange={setValue}
        onSelectLocation={onSelectLocation}
        placeholder="e.g. Rouiba"
        {...props}
      />
    </I18nProvider>
  );
}

describe("LocationAutocomplete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces local location searches when input changes rapidly", async () => {
    vi.useFakeTimers();
    api.searchLocations.mockResolvedValue(PRESET_OPTIONS);

    render(<ControlledAutocomplete />);
    const input = screen.getByLabelText("Departure municipality");

    fireEvent.change(input, { target: { value: "R" } });
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: "Ro" } });
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: "Rou" } });

    expect(api.searchLocations).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    expect(api.searchLocations).toHaveBeenCalledTimes(1);
    expect(api.searchLocations).toHaveBeenCalledWith("Rou", false, {
      signal: expect.any(AbortSignal),
    });
  });

  it("displays local suggestions and selects an option via mouseDown", async () => {
    api.searchLocations.mockResolvedValue(PRESET_OPTIONS);
    const onSelectLocation = vi.fn();
    const user = userEvent.setup();

    render(<ControlledAutocomplete onSelectLocation={onSelectLocation} />);
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);

    const campusOption = await screen.findByText("USTHB — Bab Ezzouar (Bab Ezzouar, Alger)");
    expect(campusOption).toBeInTheDocument();
    expect(screen.getByText("Campus")).toBeInTheDocument();
    expect(screen.getByText("Town")).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: /Rouiba, Alger/i }));

    expect(onSelectLocation).toHaveBeenCalledTimes(1);
    expect(onSelectLocation).toHaveBeenCalledWith(PRESET_OPTIONS[1]);
    expect(input).toHaveValue("Rouiba");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("performs remote lookup, shows loading state, and renders OSM results", async () => {
    let resolveRemote;
    const remotePromise = new Promise((resolve) => {
      resolveRemote = resolve;
    });

    api.searchLocations.mockImplementation((_query, remote) => {
      if (remote) return remotePromise;
      return Promise.resolve([]);
    });

    const user = userEvent.setup();
    render(<ControlledAutocomplete initialValue="Bab El Oued" />);

    const findButton = screen.getByRole("button", { name: /Find coords/i });
    expect(findButton).toBeEnabled();

    await user.click(findButton);

    expect(screen.getByRole("button", { name: /Finding…/i })).toBeDisabled();
    expect(api.searchLocations).toHaveBeenCalledWith("Bab El Oued", true, {
      signal: expect.any(AbortSignal),
    });

    await act(async () => {
      resolveRemote([
        {
          name: "Bab El Oued",
          display_name: "Bab El Oued, Alger, Algérie",
          lat: 36.7911,
          lon: 3.0497,
          source: "nominatim",
        },
      ]);
    });

    expect(await screen.findByText("Bab El Oued, Alger, Algérie")).toBeInTheDocument();
    expect(screen.getByText("OSM")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Find coords/i })).toBeEnabled();
  });

  it("disables remote lookup button when query has fewer than 3 non-space characters", () => {
    api.searchLocations.mockResolvedValue([]);
    render(<ControlledAutocomplete initialValue="  " />);

    expect(screen.getByRole("button", { name: /Find coords/i })).toBeDisabled();
  });

  it("handles local search failure and empty responses gracefully", async () => {
    api.searchLocations.mockRejectedValueOnce(new Error("Network error"));
    const user = userEvent.setup();

    render(<ControlledAutocomplete />);
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    api.searchLocations.mockResolvedValueOnce([]);
    await user.type(input, "xyz");

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledWith("xyz", false, {
        signal: expect.any(AbortSignal),
      });
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("keeps existing preset suggestions when remote lookup fails", async () => {
    api.searchLocations.mockImplementation((_query, remote) => {
      if (remote) return Promise.reject(new Error("Nominatim down"));
      return Promise.resolve([PRESET_OPTIONS[1]]);
    });
    const user = userEvent.setup();

    render(<ControlledAutocomplete initialValue="Rouiba" />);
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);

    expect(await screen.findByText("Rouiba, Alger")).toBeInTheDocument();

    const findButton = screen.getByRole("button", { name: /Find coords/i });
    await user.click(findButton);

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledWith("Rouiba", true, {
        signal: expect.any(AbortSignal),
      });
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Find coords/i })).toBeEnabled();
    });
    expect(screen.getByText("Rouiba, Alger")).toBeInTheDocument();
  });

  it("auto-selects exact name match on blur when coords are not yet linked", async () => {
    api.searchLocations.mockResolvedValue(PRESET_OPTIONS);
    const onSelectLocation = vi.fn();
    const user = userEvent.setup();

    render(
      <ControlledAutocomplete
        initialValue="rouiba"
        selectedCoords={false}
        onSelectLocation={onSelectLocation}
      />
    );
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);
    await screen.findByText("Rouiba, Alger");

    await user.tab();

    expect(onSelectLocation).toHaveBeenCalledWith(PRESET_OPTIONS[1]);
  });

  it("shows validation error message and sets aria-invalid", () => {
    api.searchLocations.mockResolvedValue([]);
    render(<ControlledAutocomplete error="Departure is required." />);

    expect(screen.getByLabelText("Departure municipality")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Departure is required.")).toBeInTheDocument();
  });

  it("handles unexpected non-array local and remote responses safely", async () => {
    api.searchLocations.mockImplementation((_query, remote) => {
      if (remote) return Promise.resolve({ unexpected: true });
      return Promise.resolve(null);
    });
    const user = userEvent.setup();

    render(<ControlledAutocomplete initialValue="Rouiba" />);
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledWith("Rouiba", false, {
        signal: expect.any(AbortSignal),
      });
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Find coords/i }));

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledWith("Rouiba", true, {
        signal: expect.any(AbortSignal),
      });
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Find coords/i })).toBeEnabled();
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("preserves existing preset suggestions when remote lookup returns a non-array payload", async () => {
    api.searchLocations.mockImplementation((_query, remote) => {
      if (remote) return Promise.resolve("invalid");
      return Promise.resolve([PRESET_OPTIONS[1]]);
    });
    const user = userEvent.setup();

    render(<ControlledAutocomplete initialValue="Rouiba" />);
    const input = screen.getByLabelText("Departure municipality");
    await user.click(input);

    expect(await screen.findByText("Rouiba, Alger")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Find coords/i }));

    await waitFor(() => {
      expect(api.searchLocations).toHaveBeenCalledWith("Rouiba", true, {
        signal: expect.any(AbortSignal),
      });
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Find coords/i })).toBeEnabled();
    });
    expect(screen.getByText("Rouiba, Alger")).toBeInTheDocument();
  });

  it("aborts and ignores a stale remote lookup when input changes", async () => {
    let resolveRemote;
    let remoteSignal;
    api.searchLocations.mockImplementation((query, remote, opts) => {
      if (remote) {
        remoteSignal = opts?.signal;
        return new Promise((resolve) => {
          resolveRemote = resolve;
        });
      }
      if (query === "Blida") {
        return Promise.resolve([
          {
            name: "Université de Blida 1 — Soumaa",
            display_name: "Université de Blida 1 — Soumaa (Soumaa, Blida)",
            lat: 36.5045,
            lon: 2.8781,
            source: "preset_campus",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    const user = userEvent.setup();
    render(<ControlledAutocomplete initialValue="Bab El Oued" />);

    await user.click(screen.getByRole("button", { name: /Find coords/i }));
    expect(screen.getByRole("button", { name: /Finding…/i })).toBeDisabled();
    expect(remoteSignal?.aborted).toBe(false);

    const input = screen.getByLabelText("Departure municipality");
    fireEvent.change(input, { target: { value: "Blida" } });

    expect(remoteSignal?.aborted).toBe(true);
    expect(screen.getByRole("button", { name: /Find coords/i })).toBeEnabled();

    expect(
      await screen.findByText("Université de Blida 1 — Soumaa (Soumaa, Blida)")
    ).toBeInTheDocument();

    await act(async () => {
      resolveRemote([
        {
          name: "Stale OSM",
          display_name: "Stale OSM, Alger, Algérie",
          lat: 36.79,
          lon: 3.05,
          source: "nominatim",
        },
      ]);
    });

    expect(screen.queryByText("Stale OSM, Alger, Algérie")).not.toBeInTheDocument();
    expect(
      screen.getByText("Université de Blida 1 — Soumaa (Soumaa, Blida)")
    ).toBeInTheDocument();
  });

  it("aborts in-flight remote lookup on unmount without errors", async () => {
    let resolveRemote;
    let remoteSignal;
    api.searchLocations.mockImplementation((_query, remote, opts) => {
      if (remote) {
        remoteSignal = opts?.signal;
        return new Promise((resolve) => {
          resolveRemote = resolve;
        });
      }
      return Promise.resolve([]);
    });

    const user = userEvent.setup();
    const { unmount } = render(<ControlledAutocomplete initialValue="Bab El Oued" />);

    await user.click(screen.getByRole("button", { name: /Find coords/i }));
    expect(remoteSignal?.aborted).toBe(false);

    unmount();
    expect(remoteSignal?.aborted).toBe(true);

    await act(async () => {
      resolveRemote([
        {
          name: "Late OSM",
          display_name: "Late OSM, Alger, Algérie",
          lat: 36.79,
          lon: 3.05,
          source: "nominatim",
        },
      ]);
    });
  });

  it("ignores stale local search responses resolving out of order", async () => {
    vi.useFakeTimers();
    const deferred = [];
    api.searchLocations.mockImplementation((query, _remote, opts) => {
      let resolve;
      const promise = new Promise((res) => {
        resolve = res;
      });
      deferred.push({ query, signal: opts?.signal, resolve });
      return promise;
    });

    render(<ControlledAutocomplete />);
    const input = screen.getByLabelText("Departure municipality");
    fireEvent.focus(input);

    fireEvent.change(input, { target: { value: "Rou" } });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(deferred).toHaveLength(1);

    fireEvent.change(input, { target: { value: "Bli" } });
    expect(deferred[0].signal?.aborted).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(deferred).toHaveLength(2);

    await act(async () => {
      deferred[1].resolve([PRESET_OPTIONS[0]]);
    });
    expect(screen.getByText("USTHB — Bab Ezzouar (Bab Ezzouar, Alger)")).toBeInTheDocument();

    await act(async () => {
      deferred[0].resolve([PRESET_OPTIONS[1]]);
    });
    expect(screen.getByText("USTHB — Bab Ezzouar (Bab Ezzouar, Alger)")).toBeInTheDocument();
    expect(screen.queryByText("Rouiba, Alger")).not.toBeInTheDocument();
  });
});
