import { Component } from "react";
import { translate } from "../i18n/runtime";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || translate("An unexpected interface error occurred."),
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-charcoal">
        <div className="w-full max-w-md rounded-window border border-border bg-surface p-6 shadow-panel">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-campus">
            {translate("CoVoitCampus Recovery")}
          </p>
          <h1 className="mt-2 font-heading text-xl font-extrabold text-charcoal">
            {translate("Something interrupted this view")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {this.state.message} {translate("Your session and ride data remain safe.")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-press inline-flex min-h-[42px] items-center rounded-control bg-forest px-4 text-sm font-semibold text-onforest hover:bg-forest-hover"
            >
              {translate("Reload page")}
            </button>
            <a
              href="/"
              className="btn-press inline-flex min-h-[42px] items-center rounded-control border border-border bg-elevated px-4 text-sm font-semibold text-charcoal hover:bg-surface"
            >
              {translate("Go home")}
            </a>
          </div>
        </div>
      </div>
    );
  }
}
