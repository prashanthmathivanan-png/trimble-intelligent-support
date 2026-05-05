import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import router from "./router";
import { RouterProvider } from "react-router-dom";
import { NotificationProvider } from "../providers/NotificationProvider";

describe("Router Integration", () => {
  it("should render the authentication page at root (shows loader)", () => {
    render(
      <NotificationProvider>
        <RouterProvider router={router} />
      </NotificationProvider>,
    );
    // Should show the loading spinner
    expect(document.querySelector("modus-wc-loader")).toBeTruthy();
  });

  it("should render the home page at /home (shows loader)", () => {
    window.history.pushState({}, "", "/home");
    render(
      <NotificationProvider>
        <RouterProvider router={router} />
      </NotificationProvider>,
    );
    // Should show the loading spinner
    expect(document.querySelector("modus-wc-loader")).toBeTruthy();
  });
});
