
import { useEffect } from "react";

export default function Launch({ onComplete }) {

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="launch-screen">

      <div className="launch-content">

        <div className="launch-logo">
          Campus<span>Cash</span>
        </div>

        <p className="launch-tagline">
          Know where your pocket money goes.
        </p>

        <div className="launch-icon">
          ₹
        </div>

        <h2>Manage Money. Build Better Habits.</h2>

        <p className="launch-description">
          Track your pocket money, manage expenses
          and make smarter financial decisions.
        </p>

        <div className="launch-loader">
          <div className="launch-progress"></div>
        </div>

        <p className="launch-loading">
          Loading your CampusCash experience...
        </p>

      </div>

      <div className="launch-footer">
        CampusCash · Made for students
      </div>

    </div>
  );
}
