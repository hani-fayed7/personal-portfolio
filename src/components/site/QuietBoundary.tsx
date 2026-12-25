"use client";

import { Component, type ReactNode } from "react";

/**
 * Wraps a decorative part (the 3D window, the magnifier pointer). If it fails, for example because
 * its file couldn't be downloaded, it is simply left out instead of taking the page down.
 */
export class QuietBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("A decorative part of the page was left out:", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
