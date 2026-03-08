import { useState } from "react";
import "./login.scss";
import { loginMatrix } from "../../services/matrixClient";

export default function Login({ setClient }) {

  const [username,setUsername] = useState("");
  const [password,setPassword] = useState("");
  const [loading,setLoading] = useState(false);

  const handleLogin = async ()=>{

    if(!username || !password) return;

    setLoading(true);

    try{

      const client = await loginMatrix(username,password);

      setClient(client);

    }
    catch(err){

      console.error(err);
      alert("Login Failed");

    }

    setLoading(false);

  }

  return(

    <div className="login-page">

      <div className="login-box">

        <h2>Matrix Chat</h2>

        <input
          placeholder="Matrix ID"
          onChange={(e)=>setUsername(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          onChange={(e)=>setPassword(e.target.value)}
        />

        <button onClick={handleLogin}>
          {loading ? "Logging in..." : "Login"}
        </button>

      </div>

    </div>

  )

}