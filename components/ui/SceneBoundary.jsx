'use client';

import { Component } from 'react';

// Keeps a failed 3D scene (no WebGL, asset error) from taking down the page.
export default class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (this.props.onError) this.props.onError(error);
    console.error('3D scene failed:', error);
  }

  render() {
    if (this.state.failed) {
      return (
        this.props.fallback ?? (
          <div className="scene-fallback">3D view unavailable on this device.</div>
        )
      );
    }
    return this.props.children;
  }
}
