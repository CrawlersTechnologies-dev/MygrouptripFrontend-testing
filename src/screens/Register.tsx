import React from "react";
import Login from "./Login";

/**
 * Register Page
 *
 * In MyGroupTrip's unified traveler identity architecture, registration and login
 * are unified into a single mobile-first OTP identity flow.
 * There is no separate password or duplicate signup screen.
 */
export default function Register(): React.ReactElement {
  return <Login />;
}
