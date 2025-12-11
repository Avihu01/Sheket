import React, { useState } from "react";

//login handling

const Login = function (props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = function (e) {
    e.preventDefault();
    if (!username || !password) {
      window.alert("Please enter username and password.");
      return;
    }
    setBusy(true);
    props.onLogin(username.trim(), password, function (err, user) {
      setBusy(false);
      if (err) {
        var msg = (err && err.error) || (err && err.message) || "Login failed";
        window.alert(msg);
      } else {
        // successful
      }
    });
  };

  return (
    <form onSubmit={submit} style={{ maxWidth: 360, margin: "0 auto", padding: "2rem" }}>
      <h5 className="mb-3 text-center">Login</h5>
      <div className="mb-3">
        <label className="form-label small">Username</label>
        <input
          className="form-control"
          value={username}
          onChange={function (e) { setUsername(e.target.value); }}
        />
      </div>
      <div className="mb-3">
        <label className="form-label small">Password</label>
        <input
          type="password"
          className="form-control"
          value={password}
          onChange={function (e) { setPassword(e.target.value); }}
        />
      </div>
      <div className="d-grid gap-2 mb-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Logging in…" : "Login"}
        </button>
      </div>
      <div className="text-center">
        <button type="button" className="btn btn-link btn-sm" onClick={props.onGotoRegister} disabled={busy}>
          Create new account
        </button>
      </div>
    </form>
  );
};

export default Login;