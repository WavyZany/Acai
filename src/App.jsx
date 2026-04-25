import { useState } from "react"
import { analyzeRoom, analyzeFurniture, generatePlacement } from "./hooks/useGemini"
import { fileToBase64, createPreviewUrl, validateImageFile } from "./utils/imageUtils"

const initialState = {
  // UI state
  stage: 1,
  loading: false,
  loadingMessage: "",
  error: null,

  // Room pipeline
  roomImageUrl: null,
  roomImageBase64: null,
  roomAnalysis: null,

  // Furniture pipeline
  furnitureImageUrl: null,
  furnitureImageBase64: null,
  furnitureAnalysis: null,

  // Placement
  placement: null,
}

export default function App() {
  const [state, setState] = useState(initialState)

  // ── Helper to update individual state fields ─────────────────────────────
  const update = (fields) => setState((prev) => ({ ...prev, ...fields }))

  // ── Room image upload handler ─────────────────────────────────────────────
  const handleRoomFile = async (file) => {
    const validation = validateImageFile(file)
    if (!validation.valid) {
      update({ error: validation.error })
      return
    }

    update({
      error: null,
      roomImageUrl: createPreviewUrl(file),
      roomImageBase64: null,
      roomAnalysis: null,
    })

    const base64 = await fileToBase64(file)
    update({ roomImageBase64: base64 })
  }

  // ── Furniture image upload handler ────────────────────────────────────────
  const handleFurnitureFile = async (file) => {
    const validation = validateImageFile(file)
    if (!validation.valid) {
      update({ error: validation.error })
      return
    }

    update({
      error: null,
      furnitureImageUrl: createPreviewUrl(file),
      furnitureImageBase64: null,
      furnitureAnalysis: null,
      placement: null,
    })

    const base64 = await fileToBase64(file)
    update({ furnitureImageBase64: base64 })
  }

  // ── Stage 1 → 2: Scan room ────────────────────────────────────────────────
  const handleScanRoom = async () => {
    if (!state.roomImageBase64) return

    update({
      loading: true,
      loadingMessage: "Scanning room architecture...",
      error: null,
    })

    const roomAnalysis = await analyzeRoom(state.roomImageBase64)

    update({
      loading: false,
      roomAnalysis,
      stage: 2,
    })
  }

  // ── Stage 2 → 3: Analyze furniture and generate placement ─────────────────
  const handlePlaceInRoom = async () => {
    if (!state.furnitureImageBase64) return

    // Step 1: Analyze the furniture photo
    update({
      loading: true,
      loadingMessage: "Extracting furniture details...",
      error: null,
    })

    const furnitureAnalysis = await analyzeFurniture(state.furnitureImageBase64)

    // Step 2: Generate placement using both analyses
    update({ loadingMessage: "Computing optimal placement..." })

    const placement = await generatePlacement(state.roomAnalysis, furnitureAnalysis)

    update({
      loading: false,
      furnitureAnalysis,
      placement,
      stage: 3,
    })
  }

  // ── Reset everything back to Stage 1 ─────────────────────────────────────
  const handleReset = () => {
    setState(initialState)
  }

  // ── Render the correct stage ──────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0C0A08", color: "#EDE8E0" }}>

      {/* Temporary stage indicator so you can see state changing */}
      <div style={{ padding: 20, fontFamily: "monospace", color: "#C4A265" }}>
        STAGE: {state.stage} |
        LOADING: {state.loading ? "yes" : "no"} |
        ROOM: {state.roomAnalysis ? "✓" : "–"} |
        FURNITURE: {state.furnitureAnalysis ? "✓" : "–"} |
        PLACEMENT: {state.placement ? "✓" : "–"}
      </div>

      {state.error && (
        <div style={{ padding: "10px 20px", color: "#C47A65", fontFamily: "monospace" }}>
          Error: {state.error}
        </div>
      )}

      {state.loading && (
        <div style={{ padding: "10px 20px", color: "#C4A265", fontFamily: "monospace" }}>
          {state.loadingMessage}
        </div>
      )}

      {/* ── Stage 1 ── */}
      {state.stage === 1 && (
        <div style={{ padding: 40 }}>
          <h2 style={{ color: "#EDE8E0" }}>Stage 1 — Upload Room Photo</h2>

          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleRoomFile(e.target.files[0])}
            style={{ display: "block", marginBottom: 20, color: "#EDE8E0" }}
          />

          {state.roomImageUrl && (
            <img
              src={state.roomImageUrl}
              alt="Room preview"
              style={{ width: 300, borderRadius: 8, marginBottom: 20, display: "block" }}
            />
          )}

          <button
            onClick={handleScanRoom}
            disabled={!state.roomImageBase64 || state.loading}
            style={{
              padding: "12px 32px",
              background: state.roomImageBase64 ? "#C4A265" : "#2A2722",
              color: state.roomImageBase64 ? "#0C0A08" : "#5A5650",
              border: "none",
              borderRadius: 100,
              cursor: state.roomImageBase64 ? "pointer" : "not-allowed",
              fontWeight: 700,
            }}
          >
            {state.loading ? state.loadingMessage : "Scan Room →"}
          </button>
        </div>
      )}

      {/* ── Stage 2 ── */}
      {state.stage === 2 && (
        <div style={{ padding: 40 }}>
          <h2 style={{ color: "#EDE8E0" }}>Stage 2 — Upload Furniture Photo</h2>

          {/* Room analysis summary */}
          {state.roomAnalysis && (
            <div style={{
              background: "#181613",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
              fontFamily: "monospace",
              fontSize: 13,
              color: "#A09888",
            }}>
              <div style={{ color: "#C4A265", marginBottom: 8 }}>ROOM SCANNED ✓</div>
              <div>Style: {state.roomAnalysis.style}</div>
              <div>Lighting: {state.roomAnalysis.lighting}</div>
              <div>Floor: {state.roomAnalysis.floorType}</div>
              <div>Mood: {state.roomAnalysis.mood}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {state.roomAnalysis.palette?.map((color, i) => (
                  <div
                    key={i}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      background: color,
                      border: "1px solid #2A2722"
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFurnitureFile(e.target.files[0])}
            style={{ display: "block", marginBottom: 20, color: "#EDE8E0" }}
          />

          {state.furnitureImageUrl && (
            <img
              src={state.furnitureImageUrl}
              alt="Furniture preview"
              style={{ width: 300, borderRadius: 8, marginBottom: 20, display: "block" }}
            />
          )}

          <button
            onClick={handlePlaceInRoom}
            disabled={!state.furnitureImageBase64 || state.loading}
            style={{
              padding: "12px 32px",
              background: state.furnitureImageBase64 ? "#C4A265" : "#2A2722",
              color: state.furnitureImageBase64 ? "#0C0A08" : "#5A5650",
              border: "none",
              borderRadius: 100,
              cursor: state.furnitureImageBase64 ? "pointer" : "not-allowed",
              fontWeight: 700,
            }}
          >
            {state.loading ? state.loadingMessage : "Place in Room →"}
          </button>
        </div>
      )}

      {/* ── Stage 3 ── */}
      {state.stage === 3 && (
        <div style={{ padding: 40 }}>
          <h2 style={{ color: "#EDE8E0" }}>Stage 3 — Placement Preview</h2>

          {state.furnitureAnalysis && (
            <div style={{
              background: "#181613",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
              fontFamily: "monospace",
              fontSize: 13,
              color: "#A09888",
            }}>
              <div style={{ color: "#C4A265", marginBottom: 8 }}>FURNITURE ANALYZED ✓</div>
              <div>Model: {state.furnitureAnalysis.selectedModel}</div>
              <div>Style: {state.furnitureAnalysis.style}</div>
              <div>Material: {state.furnitureAnalysis.material}</div>
              <div>Dimensions: {state.furnitureAnalysis.width}m × {state.furnitureAnalysis.height}m × {state.furnitureAnalysis.depth}m</div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <div style={{ width: 24, height: 24, borderRadius: 4, background: state.furnitureAnalysis.primaryColor, border: "1px solid #2A2722" }} />
                <div style={{ width: 24, height: 24, borderRadius: 4, background: state.furnitureAnalysis.secondaryColor, border: "1px solid #2A2722" }} />
              </div>
            </div>
          )}

          {state.placement && (
            <div style={{
              background: "#181613",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
              fontFamily: "monospace",
              fontSize: 13,
              color: "#A09888",
            }}>
              <div style={{ color: "#C4A265", marginBottom: 8 }}>PLACEMENT GENERATED ✓</div>
              <div>Position: x={state.placement.x?.toFixed(2)}, z={state.placement.z?.toFixed(2)}</div>
              <div>Rotation: {state.placement.rotationY?.toFixed(2)} rad</div>
              <div>Harmony: {state.placement.harmony}/100</div>
              <div style={{ marginTop: 8 }}>{state.placement.narrative}</div>
            </div>
          )}

          <button
            onClick={handleReset}
            style={{
              padding: "12px 32px",
              background: "transparent",
              color: "#C4A265",
              border: "1px solid #C4A265",
              borderRadius: 100,
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            ← Start Over
          </button>
        </div>
      )}
    </div>
  )
}