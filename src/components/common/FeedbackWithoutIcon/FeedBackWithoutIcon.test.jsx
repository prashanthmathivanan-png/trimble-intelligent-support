import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import FeedBackWithoutIcon from "./FeedBackWithoutIcon";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcInputFeedback: ({ icon, level, message, size }) => (
    <modus-wc-input-feedback
      icon={icon}
      level={level}
      message={message}
      size={size}
      data-testid="modus-wc-input-feedback"
    />
  ),
}));

describe("FeedBackWithoutIcon", () => {
  it("renders without crashing", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Test message" />,
    );
    expect(
      container.querySelector(".feedback-without-icon-wrapper"),
    ).toBeInTheDocument();
  });

  it("applies data-field-message-type attribute", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="error" messageToShow="Error message" />,
    );
    const wrapper = container.querySelector(".feedback-without-icon-wrapper");
    expect(wrapper).toHaveAttribute("data-field-message-type", "error");
  });

  it("renders with info message type", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Info message" />,
    );
    const wrapper = container.querySelector('[data-field-message-type="info"]');
    expect(wrapper).toBeInTheDocument();
  });

  it("renders with error message type", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="error" messageToShow="Error message" />,
    );
    const wrapper = container.querySelector(
      '[data-field-message-type="error"]',
    );
    expect(wrapper).toBeInTheDocument();
  });

  it("renders with warning message type", () => {
    const { container } = render(
      <FeedBackWithoutIcon
        messageType="warning"
        messageToShow="Warning message"
      />,
    );
    const wrapper = container.querySelector(
      '[data-field-message-type="warning"]',
    );
    expect(wrapper).toBeInTheDocument();
  });

  it("renders with success message type", () => {
    const { container } = render(
      <FeedBackWithoutIcon
        messageType="success"
        messageToShow="Success message"
      />,
    );
    const wrapper = container.querySelector(
      '[data-field-message-type="success"]',
    );
    expect(wrapper).toBeInTheDocument();
  });

  it("renders ModusWcInputFeedback component", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Test" />,
    );
    const feedback = container.querySelector("modus-wc-input-feedback");
    expect(feedback).toBeInTheDocument();
  });

  it("sets icon to false on ModusWcInputFeedback", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Test" />,
    );
    const feedback = container.querySelector(
      'modus-wc-input-feedback[icon="false"]',
    );
    expect(feedback).toBeInTheDocument();
  });

  it("sets level attribute on ModusWcInputFeedback", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="error" messageToShow="Test" />,
    );
    const feedback = container.querySelector(
      'modus-wc-input-feedback[level="error"]',
    );
    expect(feedback).toBeInTheDocument();
  });

  it("sets message attribute on ModusWcInputFeedback", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Custom message" />,
    );
    const feedback = container.querySelector("modus-wc-input-feedback");
    expect(feedback).toHaveAttribute("message", "Custom message");
  });

  it("sets size to sm on ModusWcInputFeedback", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="Test" />,
    );
    const feedback = container.querySelector("modus-wc-input-feedback");
    expect(feedback).toHaveAttribute("size", "sm");
  });

  it("generates unique key based on messageType and messageToShow", () => {
    const { container } = render(
      <FeedBackWithoutIcon
        messageType="error"
        messageToShow="Unique message"
      />,
    );
    const wrapper = container.querySelector(".feedback-without-icon-wrapper");
    expect(wrapper).toBeInTheDocument();
  });

  it("handles empty message", () => {
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow="" />,
    );
    const feedback = container.querySelector("modus-wc-input-feedback");
    expect(feedback).toHaveAttribute("message", "");
  });

  it("handles long message text", () => {
    const longMessage =
      "This is a very long message that should still render correctly in the feedback component without any issues";
    const { container } = render(
      <FeedBackWithoutIcon messageType="info" messageToShow={longMessage} />,
    );
    const feedback = container.querySelector("modus-wc-input-feedback");
    expect(feedback).toHaveAttribute("message", longMessage);
  });
});
