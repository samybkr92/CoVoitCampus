import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../i18n/I18nContext";
import { BookingStatusBadge, RideStatusBadge } from "./StatusBadge";

describe("StatusBadge", () => {
  it("renders ride and booking statuses", () => {
    render(
      <I18nProvider>
        <RideStatusBadge status="PUBLISHED" />
        <BookingStatusBadge status="ACCEPTED" />
      </I18nProvider>
    );

    expect(screen.getByText("Open")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });
});
