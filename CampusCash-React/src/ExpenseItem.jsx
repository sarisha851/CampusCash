import { PureComponent } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../utils/dates";
import { money } from "../utils/money";

export default class ExpenseItem extends PureComponent {
  handleDelete = () => this.props.onDelete(this.props.expense);

  render() {
    const { expense } = this.props;
    return (
      <div className="entry">
        <div className="entry-top">
          <div>
            <div className="entry-name">{expense.description}</div>
            <div className="entry-meta">
              {expense.category} · {formatDate(expense.date)} · {expense.needsWants}
            </div>
          </div>
          <div className="entry-amount">{money(expense.amount)}</div>
        </div>
        <div className="entry-actions">
          <Link className="small-button" to={`/entries/${expense.id}`} aria-label={`Edit ${expense.description}`}>
            Edit
          </Link>
          <button
            type="button"
            className="small-button delete"
            onClick={this.handleDelete}
            aria-label={`Delete ${expense.description}`}
          >
            Delete
          </button>
        </div>
      </div>
    );
  }
}