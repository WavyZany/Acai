import { useState } from "react"
import { analyzeRoom, analyzeFurniture, generatePlacement } from "./hooks/useGemini"
import { fileToBase64, createPreviewUrl, validateImageFile } from "./utils/imageUtils"
import Header from "./components/Header"
import StageOne from "./components/StageOne"
import StageTwo from "./components/StageTwo"
import StageThree from "./components/StageThree"
import "./App.css"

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
  visionDetection: null,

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

    // Step 1: Detect furniture type with Cloud Vision API
    update({
      loading: true,
      loadingMessage: "Detecting furniture type with Cloud Vision...",
      error: null,
    })

    // Step 2: Analyze the furniture photo with Gemini (includes Vision detection)
    update({ loadingMessage: "Extracting furniture details with Gemini..." })

    const furnitureAnalysis = await analyzeFurniture(state.furnitureImageBase64)

    // Step 3: Generate placement using both analyses
    update({ loadingMessage: "Computing optimal placement..." })

    const placement = await generatePlacement(state.roomAnalysis, furnitureAnalysis)

    update({
      loading: false,
      furnitureAnalysis,
      visionDetection: furnitureAnalysis.visionDetection,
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
    <div className="app">
      <Header currentStage={state.stage} />
      
      <main className="main-content">
        {state.error && (
          <div className="error-banner">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2"/>
              <path d="M10 6V10M10 13V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            {state.error}
          </div>
        )}

        {state.stage === 1 && (
          <StageOne
            onFileSelect={handleRoomFile}
            onNext={handleScanRoom}
            hasFile={!!state.roomImageBase64}
            loading={state.loading}
            loadingMessage={state.loadingMessage}
          />
        )}

        {state.stage === 2 && (
          <StageTwo
            onFileSelect={handleFurnitureFile}
            onNext={handlePlaceInRoom}
            hasFile={!!state.furnitureImageBase64}
            loading={state.loading}
            loadingMessage={state.loadingMessage}
            roomAnalysis={state.roomAnalysis}
            visionDetection={state.visionDetection}
          />
        )}

        {state.stage === 3 && (
          <StageThree
            roomAnalysis={state.roomAnalysis}
            furnitureAnalysis={state.furnitureAnalysis}
            placement={state.placement}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  )
}

// Made with Bob
