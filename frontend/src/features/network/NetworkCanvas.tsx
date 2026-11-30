import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
} from 'd3-force'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import { useReducedMotion } from 'framer-motion'
import { useEffect, useEffectEvent, useImperativeHandle, useRef, type Ref } from 'react'
import type { Risk } from '../../types/domain'
import type { Graph, GraphLink, GraphNode } from './buildGraph'

export type NetworkCanvasHandle = {
  zoomIn: () => void
  zoomOut: () => void
  fit: () => void
  focus: (id: string) => void
}

type Colors = Record<Risk | 'line' | 'signal' | 'label' | 'ink', string>

function readColors(): Colors {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    Low: v('--color-risk-low'),
    Medium: v('--color-risk-medium'),
    High: v('--color-risk-high'),
    Critical: v('--color-risk-critical'),
    line: v('--color-fg-3'),
    signal: v('--color-signal'),
    label: v('--color-fg'),
    ink: v('--color-ink'),
  }
}

const end = (x: string | GraphNode) => x as GraphNode

/**
 * Draws the graph on a <canvas>. d3-force computes positions, d3-zoom
 * handles wheel/pinch zoom and drag-to-pan. Click a node to select it.
 */
export function NetworkCanvas({
  graph,
  selectedId,
  highlightSuspicious,
  onSelect,
  label,
  ref,
}: {
  graph: Graph
  selectedId: string | null
  highlightSuspicious: boolean
  onSelect: (id: string | null) => void
  /** Text alternative describing the graph. */
  label: string
  ref?: Ref<NetworkCanvasHandle>
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion()
  // Always calls the latest onSelect without rebuilding the layout.
  const select_ = useEffectEvent(onSelect)

  // Values the draw loop reads without re-running the setup effect.
  const state = useRef({
    transform: zoomIdentity as ZoomTransform,
    width: 0,
    height: 0,
    selectedId: null as string | null,
    hoverId: null as string | null,
    highlight: false,
    sim: null as Simulation<GraphNode, GraphLink> | null,
    zoom: null as ZoomBehavior<HTMLCanvasElement, unknown> | null,
    draw: () => {},
    fit: () => {},
    /** Last known node positions, so a data refresh doesn't reshuffle the layout. */
    positions: new Map<string, { x: number; y: number }>(),
    /** The simulation's node copies (with live x/y). */
    nodes: [] as GraphNode[],
  })

  // Keep selection/highlight in sync, then redraw.
  useEffect(() => {
    state.current.selectedId = selectedId
    state.current.highlight = highlightSuspicious
    state.current.draw()
  }, [selectedId, highlightSuspicious])

  // Build simulation, zoom and drawing whenever the graph changes.
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !wrap || !ctx) return

    const s = state.current
    const colors = readColors()

    // d3-force writes x/y onto the objects it simulates, so it gets its own
    // copies (the graph prop must not be changed). Nodes placed before
    // keep their old position, so a data refresh doesn't reshuffle the view.
    let known = 0
    const nodes: GraphNode[] = graph.nodes.map((n) => {
      const p = s.positions.get(n.id)
      if (!p) return { ...n }
      known++
      return { ...n, x: p.x, y: p.y }
    })
    const links: GraphLink[] = graph.links.map((l) => ({
      ...l,
      source: typeof l.source === 'string' ? l.source : l.source.id,
      target: typeof l.target === 'string' ? l.target : l.target.id,
    }))
    s.nodes = nodes
    const suspicious = new Set(graph.clusters.filter((c) => c.suspicious).map((c) => c.id))
    let frame = 0

    const isDim = (n: GraphNode) => {
      if (s.selectedId) {
        return n.id !== s.selectedId && !graph.neighbors.get(s.selectedId)?.has(n.id)
      }
      return s.highlight && !suspicious.has(n.cluster)
    }

    const draw = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const dpr = window.devicePixelRatio || 1
        const { k, x, y } = s.transform
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, s.width, s.height)
        ctx.translate(x, y)
        ctx.scale(k, k)

        // Links: thin and quiet; flagged ones in critical red.
        for (const l of links) {
          const a = end(l.source)
          const b = end(l.target)
          const dim = isDim(a) || isDim(b)
          ctx.globalAlpha = dim ? 0.05 : l.flagged ? 0.9 : 0.28
          ctx.strokeStyle = l.flagged ? colors.Critical : colors.line
          ctx.lineWidth = (l.flagged ? 1.8 : 0.8) / Math.sqrt(k)
          ctx.beginPath()
          ctx.moveTo(a.x ?? 0, a.y ?? 0)
          ctx.lineTo(b.x ?? 0, b.y ?? 0)
          ctx.stroke()
        }

        // Nodes: circle = account, square = merchant; color = highest risk.
        for (const n of nodes) {
          ctx.globalAlpha = isDim(n) ? 0.12 : 1
          ctx.fillStyle = colors[n.risk]
          ctx.beginPath()
          if (n.kind === 'merchant') ctx.rect((n.x ?? 0) - n.r, (n.y ?? 0) - n.r, n.r * 2, n.r * 2)
          else ctx.arc(n.x ?? 0, n.y ?? 0, n.r, 0, Math.PI * 2)
          ctx.fill()
          ctx.lineWidth = 1 / k
          ctx.strokeStyle = colors.ink
          ctx.stroke()
        }

        // Selection ring + labels for the selection, its neighbours and hover.
        ctx.globalAlpha = 1
        const labelled = new Set<string>()
        if (s.selectedId) {
          labelled.add(s.selectedId)
          graph.neighbors.get(s.selectedId)?.forEach((id) => labelled.add(id))
        }
        if (s.hoverId) labelled.add(s.hoverId)
        const byId = new Map(nodes.map((n) => [n.id, n]))

        const sel = s.selectedId ? byId.get(s.selectedId) : undefined
        if (sel) {
          ctx.strokeStyle = colors.signal
          ctx.lineWidth = 2 / k
          ctx.beginPath()
          ctx.arc(sel.x ?? 0, sel.y ?? 0, sel.r + 4 / k, 0, Math.PI * 2)
          ctx.stroke()
        }

        if (k > 2.2) nodes.forEach((n) => labelled.add(n.id))
        ctx.fillStyle = colors.label
        ctx.font = `${11 / k}px "IBM Plex Mono", monospace`
        let count = 0
        for (const id of labelled) {
          const n = byId.get(id)
          if (!n || (isDim(n) && id !== s.hoverId) || count++ > 120) continue
          ctx.fillText(n.label, (n.x ?? 0) + n.r + 3 / k, (n.y ?? 0) + 3 / k)
        }
      })
    }

    // Physics: links pull pairs together, nodes repel, weak pull to centre.
    const sim = forceSimulation<GraphNode, GraphLink>(nodes)
      .force('link', forceLink<GraphNode, GraphLink>(links).id((d) => d.id).distance(28).strength(0.7))
      .force('charge', forceManyBody<GraphNode>().strength(-26).distanceMax(260))
      .force('x', forceX<GraphNode>(0).strength(0.04))
      .force('y', forceY<GraphNode>(0).strength(0.04))
      .force('collide', forceCollide<GraphNode>((d) => d.r + 1.5))
      .stop()

    const resize = () => {
      const box = wrap.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      s.width = box.width
      s.height = box.height
      canvas.width = Math.round(box.width * dpr)
      canvas.height = Math.round(box.height * dpr)
      draw()
    }

    const zoomer = zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.05, 10])
      .on('zoom', (event) => {
        s.transform = event.transform
        draw()
      })
    const selection = select(canvas)
    selection.call(zoomer).on('dblclick.zoom', null)

    const fit = () => {
      if (!nodes.length || !s.width) return
      const xs = nodes.map((n) => n.x ?? 0)
      const ys = nodes.map((n) => n.y ?? 0)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const k = Math.min(4, 0.9 / Math.max((x1 - x0) / s.width, (y1 - y0) / s.height, 1e-3))
      const t = zoomIdentity.translate(s.width / 2 - k * ((x0 + x1) / 2), s.height / 2 - k * ((y0 + y1) / 2)).scale(k)
      selection.call(zoomer.transform, t)
    }

    const sameGraph = nodes.length > 0 && known / nodes.length > 0.8

    resize()
    if (sameGraph) {
      // Data refresh: keep the view, only settle any new nodes.
      sim.alpha(0.05)
      if (reduceMotion) sim.tick(60)
      else sim.on('tick', draw).restart()
    } else {
      // New graph: lay out most of the way before showing it, then fit.
      sim.tick(reduceMotion ? 300 : 120)
      fit()
      if (!reduceMotion) sim.alpha(0.3).on('tick', draw).restart()
    }
    draw()

    const observer = new ResizeObserver(resize)
    observer.observe(wrap)

    const nodeAt = (event: MouseEvent) => {
      const [px, py] = s.transform.invert([event.offsetX, event.offsetY])
      return sim.find(px, py, 14 / s.transform.k) ?? null
    }
    const onMove = (event: MouseEvent) => {
      const n = nodeAt(event)
      canvas.style.cursor = n ? 'pointer' : 'grab'
      if ((n?.id ?? null) !== s.hoverId) {
        s.hoverId = n?.id ?? null
        draw()
      }
    }
    const onClick = (event: MouseEvent) => select_(nodeAt(event)?.id ?? null)

    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('click', onClick)

    s.sim = sim
    s.zoom = zoomer
    s.draw = draw
    s.fit = fit

    return () => {
      sim.stop()
      s.positions = new Map(nodes.map((n) => [n.id, { x: n.x ?? 0, y: n.y ?? 0 }]))
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('click', onClick)
      selection.on('.zoom', null)
    }
  }, [graph, reduceMotion])

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      const { zoom: z } = state.current
      if (z && canvasRef.current) select(canvasRef.current).call(z.scaleBy, 1.5)
    },
    zoomOut: () => {
      const { zoom: z } = state.current
      if (z && canvasRef.current) select(canvasRef.current).call(z.scaleBy, 1 / 1.5)
    },
    fit: () => state.current.fit(),
    focus: (id) => {
      const { zoom: z, width, height } = state.current
      const n = state.current.nodes.find((node) => node.id === id)
      if (!z || !n || !canvasRef.current) return
      const k = Math.max(state.current.transform.k, 2.5)
      const t = zoomIdentity.translate(width / 2 - k * (n.x ?? 0), height / 2 - k * (n.y ?? 0)).scale(k)
      select(canvasRef.current).call(z.transform, t)
    },
  }), [])

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden rounded-md bg-ink">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="absolute inset-0 h-full w-full touch-none"
        style={{ cursor: 'grab' }}
      />
    </div>
  )
}
