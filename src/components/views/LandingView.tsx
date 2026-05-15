'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAppStore } from '@/lib/store'
import { SEPHIROTH } from '@/lib/constants'
import {
  BookOpen,
  GraduationCap,
  TreePine,
  Trophy,
  ChevronDown,
  Sparkles,
  ArrowRight,
  Star,
} from 'lucide-react'

// ─── Animation helpers ─────────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
}

const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

// ─── Mystical floating symbols ─────────────────────────────────────────────────

function FloatingSymbols() {
  const symbols = [
    { char: '✦', x: '10%', y: '15%', delay: 0, size: 'text-lg' },
    { char: '⟡', x: '85%', y: '20%', delay: 0.8, size: 'text-xl' },
    { char: '✧', x: '20%', y: '70%', delay: 1.6, size: 'text-base' },
    { char: '✦', x: '75%', y: '65%', delay: 0.4, size: 'text-sm' },
    { char: '⟡', x: '50%', y: '10%', delay: 1.2, size: 'text-lg' },
    { char: '✧', x: '90%', y: '80%', delay: 2.0, size: 'text-xl' },
    { char: '✦', x: '5%', y: '85%', delay: 0.6, size: 'text-sm' },
    { char: '⟡', x: '40%', y: '80%', delay: 1.4, size: 'text-base' },
  ]

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {symbols.map((s, i) => (
        <motion.span
          key={i}
          className={`absolute ${s.size} text-gold/20 select-none`}
          style={{ left: s.x, top: s.y }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 0.6, 0.3, 0.6],
            scale: [0.5, 1, 0.8, 1],
            y: [0, -12, 0, -12],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            delay: s.delay,
            ease: 'easeInOut',
          }}
        >
          {s.char}
        </motion.span>
      ))}
    </div>
  )
}

// ─── Tree of Life Silhouette (CSS-only decorative element) ─────────────────────

function TreeOfLifeSilhouette() {
  // Positions roughly matching the Tree of Life layout
  const nodePositions = [
    { x: 50, y: 8 },   // Kether
    { x: 30, y: 22 },  // Hohmah
    { x: 70, y: 22 },  // Binah
    { x: 20, y: 40 },  // Hessed
    { x: 80, y: 40 },  // Gebourah
    { x: 50, y: 48 },  // Tiphéreth
    { x: 25, y: 65 },  // Netsah
    { x: 75, y: 65 },  // Hod
    { x: 50, y: 75 },  // Iésod
    { x: 50, y: 92 },  // Malhouth
  ]

  // Connections between sephirah
  const connections: [number, number][] = [
    [0, 1], [0, 2], [0, 5],
    [1, 2], [1, 3], [1, 5],
    [2, 4], [2, 5],
    [3, 4], [3, 5], [3, 6],
    [4, 5], [4, 7],
    [5, 6], [5, 7], [5, 8],
    [6, 7], [6, 8],
    [7, 8],
    [8, 9], [6, 9], [7, 9],
  ]

  return (
    <div className="relative w-48 h-64 md:w-56 md:h-72 mx-auto" aria-hidden="true">
      {/* Glow behind the tree */}
      <div className="absolute inset-0 rounded-full bg-gold/5 blur-3xl animate-pulse-glow" />

      {/* SVG for connections and nodes */}
      <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
        {/* Connection lines */}
        {connections.map(([from, to], i) => (
          <motion.line
            key={i}
            x1={nodePositions[from].x}
            y1={nodePositions[from].y}
            x2={nodePositions[to].x}
            y2={nodePositions[to].y}
            stroke="oklch(0.75 0.15 75 / 20%)"
            strokeWidth="0.3"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.5, delay: 0.8 + i * 0.05, ease: 'easeOut' }}
          />
        ))}

        {/* Nodes */}
        {nodePositions.map((pos, i) => (
          <motion.circle
            key={i}
            cx={pos.x}
            cy={pos.y}
            r="2.5"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 + i * 0.08, ease: 'backOut' }}
          >
            <animate
              attributeName="fill"
              values={SEPHIROTH[i]?.color || '#D4AF37'}
              dur="4s"
              repeatCount="indefinite"
            />
          </motion.circle>
        ))}

        {/* Glow circles around each node */}
        {nodePositions.map((pos, i) => (
          <motion.circle
            key={`glow-${i}`}
            cx={pos.x}
            cy={pos.y}
            r="5"
            fill="none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.15, 0] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 0.3 }}
            stroke={SEPHIROTH[i]?.color || '#D4AF37'}
            strokeWidth="0.5"
          />
        ))}
      </svg>
    </div>
  )
}

// ─── Feature Card ──────────────────────────────────────────────────────────────

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <motion.div variants={staggerItem}>
      <Card className="glass-card border-gold/10 hover:border-gold/25 transition-all duration-500 group h-full shimmer-hover">
        <CardContent className="p-6 flex flex-col items-center text-center gap-4">
          <div className="size-14 rounded-2xl bg-gradient-to-br from-gold/15 to-gold/5 border border-gold/15 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Icon className="size-7 text-gold" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold text-foreground mb-1.5">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ─── Sephiroth Preview ─────────────────────────────────────────────────────────

function SephirothPreview() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  return (
    <section ref={ref} className="py-16 md:py-24 px-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gold/5 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        <motion.div
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          variants={staggerContainer}
          className="text-center mb-12"
        >
          <motion.span variants={staggerItem} className="text-gold/50 text-sm tracking-widest uppercase font-medium">
            Les Dix Séphiroth
          </motion.span>
          <motion.h2 variants={staggerItem} className="font-serif text-3xl md:text-4xl font-bold mt-3 gradient-text">
            L&apos;Arbre de Vie
          </motion.h2>
          <motion.p variants={staggerItem} className="text-muted-foreground mt-3 max-w-lg mx-auto text-sm md:text-base">
            Dix émanations divines par lesquelles l&apos;Infini se révèle et crée tous les mondes
          </motion.p>
        </motion.div>

        {/* Sephiroth row */}
        <motion.div
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.3 } },
          }}
          className="flex flex-wrap justify-center gap-2 md:gap-3"
        >
          {SEPHIROTH.map((s, i) => (
            <motion.div
              key={s.id}
              variants={{
                hidden: { opacity: 0, scale: 0.5, y: 15 },
                visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
              }}
              className="flex flex-col items-center gap-1.5"
            >
              <div
                className="w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-xs md:text-sm font-serif font-bold border-2 transition-transform hover:scale-110"
                style={{
                  backgroundColor: `${s.color}20`,
                  borderColor: `${s.color}50`,
                  color: s.color,
                  boxShadow: `0 0 12px ${s.color}15`,
                }}
              >
                {s.hebrewName.slice(0, 1)}
              </div>
              <span className="text-[10px] md:text-xs text-muted-foreground font-medium whitespace-nowrap">
                {s.name}
              </span>
              <span className="text-[9px] text-muted-foreground/70 hidden md:block">
                {s.meaning}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ─── Main LandingView ──────────────────────────────────────────────────────────

export function LandingView() {
  const setHasSeenLanding = useAppStore((s) => s.setHasSeenLanding)
  const featuresRef = useRef(null)
  const featuresInView = useInView(featuresRef, { once: true, margin: '-80px' })

  const handleCTA = () => {
    setHasSeenLanding(true)
  }

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ─── Hero Section ──────────────────────────────────────────────────── */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center px-4 mystical-bg overflow-hidden"
      >
        <FloatingSymbols />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          {/* Decorative star */}
          <motion.div
            initial={{ opacity: 0, scale: 0, rotate: -180 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="mb-6 inline-flex"
          >
            <Star className="size-8 text-gold/50 animate-pulse-glow" />
          </motion.div>

          {/* Title */}
          <motion.h1
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="font-serif text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-tight"
          >
            <span className="gradient-text">De l&apos;Homme</span>
            <br />
            <span className="gradient-text">à Dieu</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="text-gold/80 text-base md:text-lg tracking-wide mt-4 font-medium"
          >
            Plateforme d&apos;Apprentissage de la Kabbale
          </motion.p>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="text-muted-foreground text-sm md:text-base mt-3 max-w-md mx-auto leading-relaxed"
          >
            Explorez la sagesse millénaire de l&apos;Arbre de Vie
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
          >
            <Button
              size="lg"
              onClick={handleCTA}
              className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white shadow-lg shadow-amber-500/25 text-base px-8 h-12 rounded-xl transition-all hover:shadow-amber-500/35 hover:scale-[1.02]"
            >
              <Sparkles className="size-5 mr-2" />
              Commencer le voyage
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={scrollToFeatures}
              className="border-gold/20 hover:border-gold/40 hover:bg-gold/5 text-gold/80 hover:text-gold text-base px-8 h-12 rounded-xl"
            >
              Découvrir
              <ChevronDown className="size-4 ml-1" />
            </Button>
          </motion.div>

          {/* Tree of Life silhouette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 1.0, ease: 'easeOut' }}
            className="mt-12 md:mt-16"
          >
            <TreeOfLifeSilhouette />
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center gap-1 text-muted-foreground/60"
          >
            <span className="text-[10px] tracking-widest uppercase">Défiler</span>
            <ChevronDown className="size-4" />
          </motion.div>
        </motion.div>
      </section>

      {/* ─── Divider ──────────────────────────────────────────────────────────── */}
      <div className="mystical-divider text-gold/25 text-sm">
        <span>✦</span>
      </div>

      {/* ─── Features Section ────────────────────────────────────────────────── */}
      <section ref={featuresRef} className="py-16 md:py-24 px-4 relative">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            animate={featuresInView ? 'visible' : 'hidden'}
            variants={staggerContainer}
            className="text-center mb-12 md:mb-16"
          >
            <motion.span variants={staggerItem} className="text-gold/50 text-sm tracking-widest uppercase font-medium">
              Fonctionnalités
            </motion.span>
            <motion.h2 variants={staggerItem} className="font-serif text-3xl md:text-4xl font-bold mt-3 gradient-text">
              Votre voyage spirituel
            </motion.h2>
            <motion.p variants={staggerItem} className="text-muted-foreground mt-3 max-w-lg mx-auto text-sm md:text-base">
              Des outils conçus pour approfondir votre compréhension de la Kabbale
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            animate={featuresInView ? 'visible' : 'hidden'}
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.2 } },
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
          >
            <FeatureCard
              icon={BookOpen}
              title="Lecteur Intégral"
              description="Lisez l'œuvre complète d'Omraam Mikhaël Aïvanhov avec une typographie soignée et immersive."
            />
            <FeatureCard
              icon={GraduationCap}
              title="Académie Kabbalistique"
              description="Des cours structurés avec quiz et flashcards pour ancrer votre connaissance."
            />
            <FeatureCard
              icon={TreePine}
              title="Arbre Séphirotique 3D"
              description="Explorez l'Arbre de Vie en trois dimensions, chaque Séphirah révèle ses mystères."
            />
            <FeatureCard
              icon={Trophy}
              title="Progression Spirituelle"
              description="Gagnez des points, débloquez des badges et suivez votre évolution sur la Voie."
            />
          </motion.div>
        </div>
      </section>

      {/* ─── Sephiroth Preview Section ────────────────────────────────────────── */}
      <SephirothPreview />

      {/* ─── Final CTA Section ────────────────────────────────────────────────── */}
      <FinalCTA onCTA={handleCTA} />
    </div>
  )
}

// ─── Final CTA Section ──────────────────────────────────────────────────────────

function FinalCTA({ onCTA }: { onCTA: () => void }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  return (
    <section
      ref={ref}
      className="relative py-20 md:py-32 px-4 overflow-hidden"
    >
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-gold/5 rounded-full blur-[120px]" />
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-purple-900/10 rounded-full blur-[100px]" />
      </div>

      <motion.div
        initial="hidden"
        animate={inView ? 'visible' : 'hidden'}
        variants={staggerContainer}
        className="relative z-10 max-w-2xl mx-auto text-center"
      >
        <motion.div variants={staggerItem} className="mb-6">
          <Sparkles className="size-10 text-gold/50 mx-auto animate-pulse-glow" />
        </motion.div>

        <motion.h2
          variants={staggerItem}
          className="font-serif text-3xl md:text-5xl font-bold gradient-text leading-tight"
        >
          Le voyage commence
          <br />
          par un premier pas
        </motion.h2>

        <motion.p
          variants={staggerItem}
          className="text-muted-foreground mt-4 max-w-md mx-auto leading-relaxed"
        >
          Rejoignez notre communauté d&apos;étudiants en Kabbale et commencez à explorer les
          mystères de l&apos;Arbre de Vie.
        </motion.p>

        <motion.div variants={staggerItem} className="mt-8">
          <Button
            size="lg"
            onClick={onCTA}
            className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white shadow-lg shadow-amber-500/25 text-base px-10 h-13 rounded-xl transition-all hover:shadow-amber-500/35 hover:scale-[1.03]"
          >
            Connexion / Inscription
            <ArrowRight className="size-5 ml-2" />
          </Button>
        </motion.div>

        <motion.p
          variants={staggerItem}
          className="text-[11px] text-muted-foreground/60 mt-6 italic"
        >
          La connaissance est un voyage, non une destination
        </motion.p>
      </motion.div>
    </section>
  )
}
