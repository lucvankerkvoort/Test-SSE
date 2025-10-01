import { useState } from "react";
import ReactMarkdown from "react-markdown";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [source, setSource] = useState(null);

  const startChat = async () => {
    if (!input.trim()) return;

    // Step 1: POST prompt
    const res = await fetch("http://localhost:4000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: input }),
    });

    const check = await res
    const { id } = await res.json();

    console.log({id, check})

    // Add user message
    setMessages((prev) => [...prev, `You: ${input}`]);
    setInput("");

    // Step 2: open SSE connection
    const evtSource = new EventSource(`http://localhost:4000/events/${id}`);
    setSource(evtSource);

    let aiMsg = "AI: ";
    setMessages((prev) => [...prev, aiMsg]);

    evtSource.onmessage = (e) => {
      aiMsg += e.data;
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = aiMsg;
        return copy;
      });
    };

    evtSource.addEventListener("done", () => {
      evtSource.close();
      setSource(null);
    });
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>Hybrid Chatbot</h1>
      <div style={{ marginBottom: "1rem" }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && startChat()}
          style={{ width: "70%", padding: "0.5rem" }}
          placeholder="Type a message..."
        />
        <button onClick={startChat} style={{ padding: "0.5rem 1rem" }}>
          Send
        </button>
      </div>
      <div
        style={{
          border: "1px solid #ccc",
          borderRadius: "6px",
          padding: "1rem",
          minHeight: "200px",
          maxHeight: "400px",
          overflowY: "auto",
        }}
      >
        {messages.map((m, i) => (
          <ReactMarkdown key={i}>{m}</ReactMarkdown>
        ))}
      </div>
    </div>
  );
}

export default App;