import { useEffect, useRef } from "react"
import * as THREE from "three"
import { buildRoom } from "./builders/roomBuilder"
import { buildLighting } from "./builders/lightingBuilder"
import { loadFurnitureModel } from "./builders/modelLoader"

const testRoomData = {
  wallColor: "#EDE6D8",
  floorType: "Hardwood",
}

const testFurnitureData = {
  selectedModel: "chair",   // must match a key in your modelRegistry
  primaryColor: "#8B7052",
  secondaryColor: "#5A4032",
  roughness: 0.75,
  metalness: 0.0,
  width: 0.55,
  height: 0.9,
  depth: 0.55,
}

export default function App() {
  const mountRef = useRef(null)

  useEffect(() => {
    const el = mountRef.current
    if (!el) return

    let renderer, raf
    let cleanup = () => {}

    const timer = setTimeout(async () => {
      const w = el.offsetWidth || 700
      const h = el.offsetHeight || 440

      renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(w, h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.setClearColor(0x0e0c0a)
      el.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60)

      buildLighting(scene)
      buildRoom(scene, testRoomData)

      // Load the furniture model and add to scene
      const furnitureGroup = await loadFurnitureModel(testFurnitureData)
      furnitureGroup.position.set(0, 0, -1)  // place it in the room
      scene.add(furnitureGroup)

      // Camera setup
      let theta = 0.45, phi = 0.55
      const radius = 10

      const updateCamera = () => {
        camera.position.set(
          radius * Math.sin(theta) * Math.cos(phi),
          radius * Math.sin(phi) + 0.5,
          radius * Math.cos(theta) * Math.cos(phi)
        )
        camera.lookAt(0, 0.8, -0.5)
      }
      updateCamera()

      let isDragging = false, lastX = 0, lastY = 0
      const onMouseDown = (e) => { isDragging = true; lastX = e.clientX; lastY = e.clientY }
      const onMouseUp = () => { isDragging = false }
      const onMouseMove = (e) => {
        if (!isDragging) return
        theta -= (e.clientX - lastX) * 0.007
        phi = Math.max(0.12, Math.min(1.3, phi + (e.clientY - lastY) * 0.006))
        lastX = e.clientX; lastY = e.clientY
        updateCamera()
      }

      renderer.domElement.addEventListener("mousedown", onMouseDown)
      window.addEventListener("mouseup", onMouseUp)
      window.addEventListener("mousemove", onMouseMove)
      renderer.domElement.style.cursor = "grab"

      const animate = () => { raf = requestAnimationFrame(animate); renderer.render(scene, camera) }
      animate()

      cleanup = () => {
        cancelAnimationFrame(raf)
        renderer.domElement.removeEventListener("mousedown", onMouseDown)
        window.removeEventListener("mouseup", onMouseUp)
        window.removeEventListener("mousemove", onMouseMove)
        renderer.dispose()
        if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement)
      }
    }, 60)

    return () => { clearTimeout(timer); cleanup() }
  }, [])

  return (
    <div style={{ padding: 40, background: "#0C0A08", minHeight: "100vh" }}>
      <div ref={mountRef} style={{ width: "100%", height: "440px", borderRadius: 16, overflow: "hidden" }} />
    </div>
  )
}