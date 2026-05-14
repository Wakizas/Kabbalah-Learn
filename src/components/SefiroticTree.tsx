'use client'

import { useRef, useState, useCallback, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { SEPHIROTH, SEPHIRAH_CONNECTIONS, type Sephirah } from '@/lib/constants'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Sparkles, Crown, Eye, Heart, Shield, BookOpen, Star, Plus, Minus } from 'lucide-react'

// ─── Sephirah Sphere Component ────────────────────────────────────────────────

interface SephirahSphereProps {
  sephirah: Sephirah
  isSelected: boolean
  onClick: (id: string) => void
}

function SephirahSphere({ sephirah, isSelected, onClick }: SephirahSphereProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const baseScale = 0.35
  const timeOffset = useMemo(() => Math.random() * Math.PI * 2, [])

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime + timeOffset

    // Gentle pulsing animation
    const pulseFactor = isSelected ? 1.25 : 1.0
    const pulse = 1 + Math.sin(t * 1.5) * 0.05
    const targetScale = baseScale * pulseFactor * pulse
    meshRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.1
    )

    // Glow ring pulsing
    if (glowRef.current) {
      const glowPulse = isSelected ? 1.4 : 1.0
      const glowScale = baseScale * 1.6 * glowPulse * (1 + Math.sin(t * 2) * 0.08)
      glowRef.current.scale.lerp(
        new THREE.Vector3(glowScale, glowScale, glowScale),
        0.1
      )
      const mat = glowRef.current.material as THREE.MeshBasicMaterial
      const targetOpacity = isSelected ? 0.25 : 0.1
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 0.1)
    }

    // Emissive intensity animation
    const meshMat = meshRef.current.material as THREE.MeshStandardMaterial
    const targetEmissive = isSelected ? 0.7 : 0.3
    meshMat.emissiveIntensity = THREE.MathUtils.lerp(meshMat.emissiveIntensity, targetEmissive, 0.1)
  })

  const sephirahColor = new THREE.Color(sephirah.color)

  return (
    <group position={[sephirah.position.x, sephirah.position.y, sephirah.position.z]}>
      {/* Main sphere */}
      <mesh
        ref={meshRef}
        scale={baseScale}
        onClick={(e) => {
          e.stopPropagation()
          onClick(sephirah.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={sephirahColor}
          emissive={sephirahColor}
          emissiveIntensity={0.3}
          roughness={0.3}
          metalness={0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Outer glow */}
      <mesh ref={glowRef} scale={baseScale * 1.6}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial
          color={sephirahColor}
          transparent
          opacity={0.1}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>

      {/* Label - inside the sphere */}
      <Html
        position={[0, 0, 0]}
        center
        distanceFactor={10}
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex flex-col items-center justify-center select-none" style={{ width: '70px', height: '70px' }}>
          <span
            className="font-bold whitespace-nowrap leading-tight"
            style={{
              fontSize: '10px',
              color: 'white',
              textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)',
            }}
          >
            {sephirah.name}
          </span>
          <span
            className="leading-tight mt-0.5"
            style={{
              fontFamily: 'serif',
              fontSize: '16px',
              color: 'rgba(255,215,0,0.85)',
              textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)',
            }}
          >
            {sephirah.hebrewName}
          </span>
        </div>
      </Html>
    </group>
  )
}

// ─── Connection Line Component ────────────────────────────────────────────────

interface ConnectionLineProps {
  start: THREE.Vector3
  end: THREE.Vector3
  index: number
}

function ConnectionLine({ start, end, index }: ConnectionLineProps) {
  const lineRef = useRef<THREE.Group>(null)
  const timeOffset = useMemo(() => index * 0.3, [index])

  useFrame((state) => {
    if (!lineRef.current) return
    const t = state.clock.elapsedTime + timeOffset
    // Subtle brightness pulse
    const opacity = 0.3 + Math.sin(t * 0.8) * 0.1
    lineRef.current.children.forEach((child) => {
      if (child instanceof THREE.Line) {
        const mat = child.material as THREE.LineBasicMaterial
        mat.opacity = opacity
      }
    })
  })

  const points = useMemo(() => [start, end], [start, end])

  return (
    <group ref={lineRef}>
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={new Float32Array([start.x, start.y, start.z, end.x, end.y, end.z])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color="#D4AF37"
          transparent
          opacity={0.3}
          linewidth={1}
        />
      </line>
    </group>
  )
}

// ─── Light Pulse Particle ─────────────────────────────────────────────────────

interface LightPulseProps {
  start: THREE.Vector3
  end: THREE.Vector3
  offset: number
  speed: number
}

function LightPulse({ start, end, offset, speed }: LightPulseProps) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (!meshRef.current) return
    const t = ((state.clock.elapsedTime * speed + offset) % 1)
    meshRef.current.position.lerpVectors(start, end, t)
    // Fade in/out at edges
    const fade = Math.sin(t * Math.PI)
    const mat = meshRef.current.material as THREE.MeshBasicMaterial
    mat.opacity = fade * 0.6
  })

  return (
    <mesh ref={meshRef} position={[start.x, start.y, start.z]}>
      <sphereGeometry args={[0.04, 8, 8]} />
      <meshBasicMaterial
        color="#FFD700"
        transparent
        opacity={0.6}
        toneMapped={false}
      />
    </mesh>
  )
}

// ─── Main 3D Scene ────────────────────────────────────────────────────────────

function SefiroticScene({
  onSephirahClick,
  selectedId,
  orbitRef,
}: {
  onSephirahClick: (id: string) => void
  selectedId: string | null
  orbitRef: React.RefObject<any>
}) {
  // Build position lookup
  const positionMap = useMemo(() => {
    const map = new Map<string, THREE.Vector3>()
    SEPHIROTH.forEach((s) => {
      map.set(s.id, new THREE.Vector3(s.position.x, s.position.y, s.position.z))
    })
    return map
  }, [])

  // Light pulses data
  const pulses = useMemo(() => {
    const result: { start: THREE.Vector3; end: THREE.Vector3; offset: number; speed: number }[] = []
    SEPHIRAH_CONNECTIONS.forEach((conn, i) => {
      const start = positionMap.get(conn[0])
      const end = positionMap.get(conn[1])
      if (start && end) {
        // 2 pulses per connection, offset
        result.push({ start, end, offset: i * 0.15, speed: 0.15 })
        result.push({ start, end, offset: i * 0.15 + 0.5, speed: 0.15 })
      }
    })
    return result
  }, [positionMap])

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} color="#FFE4B5" />
      <pointLight position={[0, 2, 5]} intensity={1.2} color="#FFD700" distance={20} decay={2} />
      <pointLight position={[0, -2, 3]} intensity={0.4} color="#B8860B" distance={15} decay={2} />
      <pointLight position={[0, 0, -3]} intensity={0.3} color="#8B6914" distance={15} decay={2} />

      {/* Star field background */}
      <Stars
        radius={50}
        depth={50}
        count={3000}
        factor={3}
        saturation={0.1}
        fade
        speed={0.5}
      />

      {/* Sephiroth Spheres */}
      {SEPHIROTH.map((s) => (
        <SephirahSphere
          key={s.id}
          sephirah={s}
          isSelected={selectedId === s.id}
          onClick={onSephirahClick}
        />
      ))}

      {/* Connection Lines */}
      {SEPHIRAH_CONNECTIONS.map((conn, i) => {
        const start = positionMap.get(conn[0])
        const end = positionMap.get(conn[1])
        if (!start || !end) return null
        return <ConnectionLine key={`line-${i}`} start={start} end={end} index={i} />
      })}

      {/* Light Pulses along paths */}
      {pulses.map((pulse, i) => (
        <LightPulse
          key={`pulse-${i}`}
          start={pulse.start}
          end={pulse.end}
          offset={pulse.offset}
          speed={pulse.speed}
        />
      ))}

      {/* Orbit Controls */}
      <OrbitControls
        ref={orbitRef}
        enablePan
        enableZoom
        enableRotate
        minDistance={4}
        maxDistance={18}
        autoRotate
        autoRotateSpeed={0.3}
        target={[0, 1.2, 0]}
        maxPolarAngle={Math.PI * 0.85}
        minPolarAngle={Math.PI * 0.15}
      />
    </>
  )
}

// ─── Info Panel ───────────────────────────────────────────────────────────────

const PILLAR_LABELS: Record<string, string> = {
  central: 'Central (Équilibre)',
  left: 'Gauche (Rigueur)',
  right: 'Droit (Clémence)',
}

function SephirahInfoPanel({
  sephirah,
  onClose,
}: {
  sephirah: Sephirah
  onClose: () => void
}) {
  const infoItems = [
    { label: 'Nom hébreu', value: sephirah.hebrewName, icon: Star },
    { label: 'Signification', value: sephirah.meaning, icon: Crown },
    { label: 'Nom divin', value: sephirah.godName, icon: Sparkles },
    { label: 'Archange', value: sephirah.archangel, icon: Shield },
    { label: 'Ordre angélique', value: sephirah.angelicOrder, icon: Star },
    { label: 'Planète', value: sephirah.planet, icon: Star },
    { label: 'Partie du corps', value: sephirah.bodyPart, icon: Heart },
    { label: 'Symbole', value: sephirah.symbol, icon: Eye },
    { label: 'Pilier', value: PILLAR_LABELS[sephirah.pillar] || sephirah.pillar, icon: BookOpen },
    { label: 'Monde', value: sephirah.world, icon: BookOpen },
  ]

  return (
    <div
      className="
        absolute z-20 pointer-events-auto
        left-0 right-0 bottom-0
        max-h-[45vh]
        md:left-auto md:right-4 md:bottom-4 md:top-4 md:w-80 md:max-h-none
      "
    >
      <Card className="h-full max-h-[45vh] md:max-h-none rounded-t-2xl md:rounded-lg bg-[#0d0d1a]/95 border-amber-500/20 backdrop-blur-md text-white overflow-y-auto shadow-2xl shadow-amber-900/20 scrollbar-thin">
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="w-12 h-1.5 bg-amber-500/40 rounded-full" />
        </div>
        <CardHeader className="pb-3 border-b border-amber-500/10">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-amber-400 font-serif text-lg">
                {sephirah.name}
              </CardTitle>
              <p
                className="text-2xl mt-1 text-amber-200/70"
                style={{ fontFamily: 'serif' }}
              >
                {sephirah.hebrewName}
              </p>
              <p className="text-amber-100/50 text-xs mt-1">{sephirah.meaning}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="text-amber-400/60 hover:text-amber-400 hover:bg-amber-500/10 -mt-1 -mr-2 shrink-0"
              onClick={onClose}
            >
              <X className="size-4" />
            </Button>
          </div>
          {/* Color indicator */}
          <div className="flex items-center gap-2 mt-2">
            <div
              className="size-3 rounded-full border border-white/20"
              style={{ backgroundColor: sephirah.color }}
            />
            <span className="text-[10px] text-amber-200/40 uppercase tracking-wider">
              {sephirah.pillar === 'central' ? 'Pilier Central' : sephirah.pillar === 'left' ? 'Pilier Gauche' : 'Pilier Droit'}
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {infoItems.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-3 py-1.5 border-b border-white/5 last:border-0"
            >
              <item.icon className="size-3.5 text-amber-500/60 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-amber-300/40 mb-0.5">
                  {item.label}
                </p>
                <p className="text-sm text-amber-50/80 leading-relaxed">
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Exported Component ───────────────────────────────────────────────────────

export default function SefiroticTree() {
  const [selectedSephirah, setSelectedSephirah] = useState<Sephirah | null>(null)
  const orbitControlsRef = useRef<any>(null)

  const handleSephirahClick = useCallback(async (id: string) => {
    const sephirah = SEPHIROTH.find((s) => s.id === id)
    if (sephirah) {
      setSelectedSephirah(sephirah)

      // Track interaction via API
      try {
        await fetch('/api/tree-interaction', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sephirah: id }),
        })
      } catch {
        // Silently fail - non-critical tracking
      }
    }
  }, [])

  const handleClosePanel = useCallback(() => {
    setSelectedSephirah(null)
  }, [])

  const handleZoomIn = useCallback(() => {
    const controls = orbitControlsRef.current
    if (!controls) return
    const camera = controls.object
    const target = controls.target
    const direction = new THREE.Vector3().subVectors(camera.position, target).normalize()
    const currentDist = camera.position.distanceTo(target)
    const newDist = Math.max(4, Math.min(18, currentDist - 1.5))
    camera.position.copy(target).addScaledVector(direction, newDist)
    controls.update()
  }, [])

  const handleZoomOut = useCallback(() => {
    const controls = orbitControlsRef.current
    if (!controls) return
    const camera = controls.object
    const target = controls.target
    const direction = new THREE.Vector3().subVectors(camera.position, target).normalize()
    const currentDist = camera.position.distanceTo(target)
    const newDist = Math.max(4, Math.min(18, currentDist + 1.5))
    camera.position.copy(target).addScaledVector(direction, newDist)
    controls.update()
  }, [])

  return (
    <div className="relative w-full h-full bg-[#0a0a14]" style={{ minHeight: 'calc(100vh - 3.5rem)' }}>
      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [0, 2, 10], fov: 45 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
        }}
        style={{ background: '#0a0a14' }}
      >
        <SefiroticScene
          onSephirahClick={handleSephirahClick}
          selectedId={selectedSephirah?.id ?? null}
          orbitRef={orbitControlsRef}
        />
      </Canvas>

      {/* Instruction overlay - responsive text */}
      {!selectedSephirah && (
        <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none px-3 sm:px-4 w-full max-w-xs sm:max-w-sm md:max-w-lg">
          <div className="bg-black/50 backdrop-blur-sm rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 md:px-4 md:py-2 border border-amber-500/10">
            <p className="text-amber-200/60 text-[9px] sm:text-[10px] md:text-xs text-center leading-tight">
              Cliquez sur une séphira pour en découvrir les associations · Tournez et zoomez avec{' '}
              <span className="sm:hidden">les gestes</span>
              <span className="hidden sm:inline md:hidden">les gestes</span>
              <span className="hidden md:inline">la souris</span>
            </p>
          </div>
        </div>
      )}

      {/* Zoom controls - positioned to avoid overlap with instruction text and info panel */}
      <div className="absolute bottom-20 md:bottom-6 left-3 md:left-4 z-30 pointer-events-none flex flex-col gap-2">
        <button
          onClick={handleZoomIn}
          className="pointer-events-auto size-10 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 hover:border-amber-500/40 active:bg-amber-500/30 transition-colors"
          aria-label="Zoom in"
        >
          <Plus className="size-5" />
        </button>
        <button
          onClick={handleZoomOut}
          className="pointer-events-auto size-10 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 hover:border-amber-500/40 active:bg-amber-500/30 transition-colors"
          aria-label="Zoom out"
        >
          <Minus className="size-5" />
        </button>
      </div>

      {/* Subtle backdrop on mobile - only dims slightly so tree remains visible */}
      {selectedSephirah && (
        <div
          className="absolute bottom-0 left-0 right-0 h-[45vh] bg-gradient-to-t from-black/30 to-transparent z-10 md:hidden pointer-events-auto"
          onClick={handleClosePanel}
          aria-hidden="true"
        />
      )}

      {/* Info Panel - bottom sheet on mobile, side panel on desktop */}
      {selectedSephirah && (
        <SephirahInfoPanel sephirah={selectedSephirah} onClose={handleClosePanel} />
      )}
    </div>
  )
}
