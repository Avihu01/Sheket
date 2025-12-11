import React, { useState } from "react";

  // registration handling

const Register = function (props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleFile = function (e) {
    const f = e.target.files && e.target.files[0];
    if (!f) {
      setAvatarFile(null);
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      window.alert("Avatar must be 5MB or smaller.");
      e.target.value = "";
      setAvatarFile(null);
      return;
    }
    setAvatarFile(f);
  };

  const handleSubmit = function (e) {
    e.preventDefault();
    if (!username || !password) {
      window.alert("Please enter username and password.");
      return;
    }
    setBusy(true);
    props.onRegister(username.trim(), password, avatarFile, function (err, user) {
      setBusy(false);
      if (err) {
        var msg = (err && err.error) || (err && err.message) || "Registration failed";
        window.alert(msg);
      } else {
        // success: user auto-logged-in by parent
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 360, margin: "0 auto", padding: "2rem" }}>
      <h5 className="mb-3 text-center">Create an account</h5>

      <div className="mb-3">
        <label className="form-label small">Username</label>
        <input className="form-control" value={username} onChange={function (e) { setUsername(e.target.value); }} />
      </div>

      <div className="mb-3">
        <label className="form-label small">Password</label>
        <input type="password" className="form-control" value={password} onChange={function (e) { setPassword(e.target.value); }} />
      </div>

      <div className="mb-3">
        <label className="form-label small">Avatar (optional, up to 5MB)</label>
        <input type="file" accept="image/*" className="form-control form-control-sm" onChange={handleFile} />
        {avatarFile && <small className="text-muted d-block mt-1">✓ {avatarFile.name}</small>}
      </div>

      <div className="d-grid gap-2 mb-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Registering…" : "Register"}</button>
      </div>

      <div className="text-center">
        <button type="button" className="btn btn-link btn-sm" onClick={props.onBack} disabled={busy}>Back to Login</button>
      </div>
    </form>
  );
};

export default Register;