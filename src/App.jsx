import { useState } from "react"
import { analyzeRoom } from "./hooks/useGemini"
import { fileToBase64 } from "./utils/imageUtils"

export default function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleFile = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setLoading(true)
    const base64 = await fileToBase64(file)
    const roomData = await analyzeRoom(base64)
    setResult(roomData)
    setLoading(false)
  }

  return (
    <div style={{ padding: 40 }}>
      <h2>Gemini Hook Test</h2>
      <input type="file" accept="image/*" onChange={handleFile} />
      {loading && <p>Analyzing...</p>}
      {result && (
        <pre style={{ marginTop: 20, background: "#f0f0f0", padding: 20 }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  )
}