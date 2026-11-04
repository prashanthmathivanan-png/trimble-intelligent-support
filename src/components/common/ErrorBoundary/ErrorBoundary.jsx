import { Component } from "react";
import ErrorCommonContainer from "./ErrorCommonContainer";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static fallbackNavigate = () => {
    window.location.href = "/home";
  };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(_error, _errorInfo) {
    // Error has been caught and logged in the error boundary state
  }

  render() {
    if (this.state.hasError) {
      return <ErrorCommonContainer fallbackNavigate={ErrorBoundary.fallbackNavigate} />;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
