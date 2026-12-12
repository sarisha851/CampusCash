import { Component } from "react";

let tabsCount = 0;

export default class Tabs extends Component {
  state = { activeId: this.props.tabs[0].id };
  base = `tabs-${++tabsCount}`;

  setActive = (id) => this.setState({ activeId: id });

  handleKeyDown = (event, index) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    const { tabs } = this.props;
    this.setActive(tabs[(index + move + tabs.length) % tabs.length].id);
  };

  render() {
    const { tabs } = this.props;
    const { activeId } = this.state;
    const active = tabs.find((t) => t.id === activeId) || tabs[0];

    return (
      <div>
        <div className="tab-list" role="tablist">
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              id={`${this.base}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={tab.id === active.id}
              aria-controls={`${this.base}-panel`}
              tabIndex={tab.id === active.id ? 0 : -1}
              className={`tab ${tab.id === active.id ? "active" : ""}`}
              onClick={() => this.setActive(tab.id)}
              onKeyDown={(e) => this.handleKeyDown(e, index)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div id={`${this.base}-panel`} role="tabpanel" aria-labelledby={`${this.base}-tab-${active.id}`}>
          {active.content}
        </div>
      </div>
    );
  }
}