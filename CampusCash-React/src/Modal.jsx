import { Component, createRef } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE = "input, select, button, [href], textarea";
let modalCount = 0;

export default class Modal extends Component {
  dialogRef = createRef();
  titleId = `modal-title-${++modalCount}`;
  previouslyFocused = null;

  componentDidMount() {
    this.previouslyFocused = document.activeElement;
    this.dialogRef.current?.querySelector(FOCUSABLE)?.focus();
    document.addEventListener("keydown", this.handleKeyDown);
  }

  componentWillUnmount() {
    document.removeEventListener("keydown", this.handleKeyDown);
    this.previouslyFocused?.focus?.();
  }

  handleKeyDown = (event) => {
    if (event.key === "Escape") this.props.onClose();
  };

  handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) this.props.onClose();
  };

  render() {
    const { title, children } = this.props;
    return createPortal(
      <div className="modal-backdrop" onMouseDown={this.handleBackdropClick}>
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby={this.titleId} ref={this.dialogRef}>
          <h2 id={this.titleId}>{title}</h2>
          {children}
        </div>
      </div>,
      document.body
    );
  }
}
