import { createElement, Fragment } from "react";
import { createBrowserRouter, Outlet, redirect, ScrollRestoration } from "react-router";
import Home from "./pages/Home";
import InterestsPage from "./pages/InterestsPage";

export const router = createBrowserRouter([
  {
    element: createElement(Fragment, null, createElement(Outlet), createElement(ScrollRestoration)),
    children: [
      { index: true, Component: Home },
      { path: "interests", Component: InterestsPage },
      { path: "projects/*", loader: () => redirect("/#experience") },
    ],
  },
]);
