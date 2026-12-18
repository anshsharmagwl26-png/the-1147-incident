import { ArrowUpRight, Link2, RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EVIDENCE, EVIDENCE_BY_ID, type EvidenceId } from '../data/evidence'
import { useInvestigationStore } from '../stores/investigationStore'
import type { BoardNodeId, BoardPosition } from '../types/evidenceBoard'
import {
  CANONICAL_DEDUCTIONS,
  getUnlockedDeductions,
  isSuspectNode,
  SUSPECT_BOARD_CARDS,
} from '../utils/evidenceBoard'

type EvidenceCollectionProps = {
  discoveredIds: EvidenceId[]
  onReview: (id: EvidenceId) => void
  onClose: () => void
  onOpenTimeline?: () => void
}

type NodeDragState = {
  nodeId: BoardNodeId
  pointerId: number
  startClientX: number
  startClientY: number
  origin: BoardPosition
  halfWidthNorm: number
  halfHeightNorm: number
  moved: boolean
}

type LinkDragState = {
  fromId: BoardNodeId
  pointerId: number
  startClientX: number
  startClientY: number
  startX: number
  startY: number
  currentX: number
  currentY: number
  moved: boolean
  hoveredTargetId: BoardNodeId | null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function findNodeIdAtPoint(clientX: number, clientY: number, excludeId?: BoardNodeId): BoardNodeId | null {
  const elements = document.elementsFromPoint(clientX, clientY)
  for (const element of elements) {
    const nodeElement = element.closest<HTMLElement>('[data-board-node-id]')
    const candidate = nodeElement?.dataset.boardNodeId as BoardNodeId | undefined
    if (candidate && candidate !== excludeId) return candidate
  }
  return null
}

function EvidenceCollection({ discoveredIds, onReview, onClose, onOpenTimeline }: EvidenceCollectionProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [nodeDrag, setNodeDrag] = useState<NodeDragState | null>(null)
  const [linkDrag, setLinkDrag] = useState<LinkDragState | null>(null)
  const [armedNodeId, setArmedNodeId] = useState<BoardNodeId | null>(null)

  const boardPositions = useInvestigationStore((state) => state.boardPositions)
  const boardConnections = useInvestigationStore((state) => state.boardConnections)
  const boardFeedback = useInvestigationStore((state) => state.boardFeedback)
  const moveBoardNode = useInvestigationStore((state) => state.moveBoardNode)
  const connectBoardNodes = useInvestigationStore((state) => state.connectBoardNodes)
  const removeBoardConnection = useInvestigationStore((state) => state.removeBoardConnection)
  const setBoardFeedback = useInvestigationStore((state) => state.setBoardFeedback)
  const resetBoardLayout = useInvestigationStore((state) => state.resetBoardLayout)

  const discovered = useMemo(
    () => EVIDENCE.filter((item) => discoveredIds.includes(item.id)),
    [discoveredIds],
  )
  const visibleNodeIds = useMemo(
    () => new Set<BoardNodeId>([
      ...SUSPECT_BOARD_CARDS.map((card) => card.id),
      ...discoveredIds,
    ]),
    [discoveredIds],
  )
  const visibleConnections = useMemo(
    () => boardConnections.filter((edge) => visibleNodeIds.has(edge.from) && visibleNodeIds.has(edge.to)),
    [boardConnections, visibleNodeIds],
  )
  const unlockedDeductions = useMemo(
    () => new Set(getUnlockedDeductions(visibleConnections)),
    [visibleConnections],
  )

  const remainingEvidence = EVIDENCE.length - discoveredIds.length

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (linkDrag || armedNodeId) {
        setLinkDrag(null)
        setArmedNodeId(null)
        return
      }
      onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [armedNodeId, linkDrag, onClose])

  function getNormalizedPointer(clientX: number, clientY: number): BoardPosition | null {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return null
    return {
      x: clamp((clientX - rect.left) / rect.width, 0.02, 0.98),
      y: clamp((clientY - rect.top) / rect.height, 0.02, 0.98),
    }
  }

  function handleNodePointerDown(event: React.PointerEvent<HTMLElement>, nodeId: BoardNodeId) {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    if ((event.target as HTMLElement).closest('button')) return

    const rect = boardRef.current?.getBoundingClientRect()
    const cardRect = event.currentTarget.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setNodeDrag({
      nodeId,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origin: boardPositions[nodeId],
      halfWidthNorm: clamp(cardRect.width / rect.width / 2, 0.06, 0.24),
      halfHeightNorm: clamp(cardRect.height / rect.height / 2, 0.06, 0.22),
      moved: false,
    })
  }

  function handleNodePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!nodeDrag || nodeDrag.pointerId !== event.pointerId) return
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return

    const deltaX = event.clientX - nodeDrag.startClientX
    const deltaY = event.clientY - nodeDrag.startClientY
    const moved = nodeDrag.moved || Math.hypot(deltaX, deltaY) > 4
    if (!moved) return

    if (!nodeDrag.moved) {
      setNodeDrag((current) => (current ? { ...current, moved: true } : null))
    }

    const minX = Math.max(0.06, nodeDrag.halfWidthNorm + 0.015)
    const maxX = Math.min(0.94, 1 - nodeDrag.halfWidthNorm - 0.015)
    const minY = Math.max(0.08, nodeDrag.halfHeightNorm + 0.02)
    const maxY = Math.min(0.92, 1 - nodeDrag.halfHeightNorm - 0.02)

    moveBoardNode(nodeDrag.nodeId, {
      x: clamp(nodeDrag.origin.x + deltaX / rect.width, minX, maxX),
      y: clamp(nodeDrag.origin.y + deltaY / rect.height, minY, maxY),
    })
  }

  function handleNodePointerUp(event: React.PointerEvent<HTMLElement>, nodeId: BoardNodeId) {
    if (!nodeDrag || nodeDrag.pointerId !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const wasDrag = nodeDrag.moved
    setNodeDrag(null)

    if (!wasDrag && armedNodeId) {
      if (armedNodeId !== nodeId) {
        connectBoardNodes(armedNodeId, nodeId)
      }
      setArmedNodeId(null)
    }
  }

  function handlePinPointerDown(event: React.PointerEvent<HTMLButtonElement>, nodeId: BoardNodeId) {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    event.stopPropagation()
    event.preventDefault()

    const startPoint = getNormalizedPointer(event.clientX, event.clientY)
    if (!startPoint) return

    event.currentTarget.setPointerCapture(event.pointerId)
    setLinkDrag({
      fromId: nodeId,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: startPoint.x,
      startY: startPoint.y,
      currentX: startPoint.x,
      currentY: startPoint.y,
      moved: false,
      hoveredTargetId: null,
    })
  }

  function handlePinPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (!linkDrag || linkDrag.pointerId !== event.pointerId) return
    const point = getNormalizedPointer(event.clientX, event.clientY)
    if (!point) return

    const moved = linkDrag.moved || Math.hypot(event.clientX - linkDrag.startClientX, event.clientY - linkDrag.startClientY) > 7
    const hoveredTargetId = moved ? findNodeIdAtPoint(event.clientX, event.clientY, linkDrag.fromId) : null

    setLinkDrag((current) => (current ? {
      ...current,
      currentX: point.x,
      currentY: point.y,
      moved,
      hoveredTargetId,
    } : null))
  }

  function handlePinPointerUp(event: React.PointerEvent<HTMLButtonElement>, nodeId: BoardNodeId) {
    if (!linkDrag || linkDrag.pointerId !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const { moved, fromId } = linkDrag
    setLinkDrag(null)

    if (moved) {
      const targetId = findNodeIdAtPoint(event.clientX, event.clientY, fromId)
      setArmedNodeId(null)
      if (targetId) connectBoardNodes(fromId, targetId)
      return
    }

    if (!armedNodeId) {
      setArmedNodeId(nodeId)
      setBoardFeedback({
        status: 'neutral',
        message: `Pin armed on ${isSuspectNode(nodeId) ? nodeId.replace('suspect:', '').toUpperCase() : nodeId}. Tap or drag to another card to link.`,
      })
      return
    }

    if (armedNodeId === nodeId) {
      setArmedNodeId(null)
      return
    }

    connectBoardNodes(armedNodeId, nodeId)
    setArmedNodeId(null)
  }

  function handlePointerCancel() {
    setNodeDrag(null)
    setLinkDrag(null)
  }

  return (
    <div
      className="evidence-backdrop evidence-backdrop--board"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="evidence-board-panel" role="dialog" aria-modal="true" aria-labelledby="collection-title">
        <header className="board-header">
          <div className="board-title-group">
            <p className="evidence-category">INVESTIGATION BOARD / CASE 01147</p>
            <h2 id="collection-title">EVIDENCE BOARD</h2>
          </div>
          <div className="board-header-meta">
            <div className="board-stat">
              <span>RECORDS</span>
              <strong>{discoveredIds.length.toString().padStart(2, '0')} <i>/</i> {EVIDENCE.length.toString().padStart(2, '0')}</strong>
            </div>
            <div className="board-stat">
              <span>DEDUCTIONS</span>
              <strong>{unlockedDeductions.size.toString().padStart(2, '0')} <i>/</i> 03</strong>
            </div>
            <button
              className="board-reset-button"
              type="button"
              onClick={resetBoardLayout}
              title="Reset card positions"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>RESET LAYOUT</span>
            </button>
            <button className="icon-button" type="button" onClick={onClose} aria-label="Close evidence board">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="board-status-strip">
          <div className="board-deduction-pills" aria-label="Canonical deductions">
            {CANONICAL_DEDUCTIONS.map((deduction) => {
              const unlocked = unlockedDeductions.has(deduction.id)
              return (
                <button
                  key={deduction.id}
                  type="button"
                  className={`board-deduction-pill${unlocked ? ' is-unlocked' : ''}`}
                  onClick={() => setBoardFeedback({
                    status: unlocked ? 'deduction' : 'neutral',
                    message: unlocked
                      ? deduction.summary
                      : `Thread ${deduction.code} unverified. Connect corroborated records on the board to establish it.`,
                  })}
                >
                  <span>{deduction.code}</span>
                  <strong>{deduction.title}</strong>
                  <small>{unlocked ? deduction.evidenceIds.join(' + ') : 'UNVERIFIED'}</small>
                </button>
              )
            })}
          </div>
          <p className={`board-feedback board-feedback--${boardFeedback.status}`} aria-live="polite">
            {boardFeedback.message}
          </p>
        </div>

        <div
          ref={boardRef}
          className="board-surface"
          aria-label="Interactive evidence board workspace"
          onClick={(event) => {
            if (event.target === event.currentTarget && armedNodeId) setArmedNodeId(null)
          }}
        >
          <svg className="board-connections-svg" aria-hidden="true">
            {visibleConnections.map((edge) => {
              const from = boardPositions[edge.from]
              const to = boardPositions[edge.to]
              return (
                <line
                  key={edge.id}
                  x1={`${from.x * 100}%`}
                  y1={`${from.y * 100}%`}
                  x2={`${to.x * 100}%`}
                  y2={`${to.y * 100}%`}
                  className={`board-thread board-thread--${edge.status}`}
                />
              )
            })}
            {linkDrag && linkDrag.moved && (
              <line
                x1={`${linkDrag.startX * 100}%`}
                y1={`${linkDrag.startY * 100}%`}
                x2={`${linkDrag.currentX * 100}%`}
                y2={`${linkDrag.currentY * 100}%`}
                className="board-thread board-thread--preview"
              />
            )}
          </svg>

          {visibleConnections.map((edge) => {
            const from = boardPositions[edge.from]
            const to = boardPositions[edge.to]
            return (
              <button
                key={`pill-${edge.id}`}
                type="button"
                className={`board-thread-node board-thread-node--${edge.status}`}
                style={{
                  left: `${((from.x + to.x) / 2) * 100}%`,
                  top: `${((from.y + to.y) / 2) * 100}%`,
                }}
                onClick={(event) => {
                  event.stopPropagation()
                  removeBoardConnection(edge.id)
                }}
                title={`${edge.message} (Click to remove thread)`}
                aria-label={`Remove thread between ${edge.from} and ${edge.to}`}
              >
                <X size={11} aria-hidden="true" />
              </button>
            )
          })}

          {SUSPECT_BOARD_CARDS.map((suspect) => {
            const position = boardPositions[suspect.id]
            const isDragging = nodeDrag?.nodeId === suspect.id && nodeDrag.moved
            const isArmed = armedNodeId === suspect.id || linkDrag?.fromId === suspect.id
            const isDropTarget = linkDrag?.hoveredTargetId === suspect.id
            return (
              <article
                key={suspect.id}
                data-board-node-id={suspect.id}
                className={`board-node board-node--suspect board-node--${suspect.accent}${isDragging ? ' is-dragging' : ''}${isArmed ? ' is-armed' : ''}${isDropTarget ? ' is-drop-target' : ''}`}
                style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
                onPointerDown={(event) => handleNodePointerDown(event, suspect.id)}
                onPointerMove={handleNodePointerMove}
                onPointerUp={(event) => handleNodePointerUp(event, suspect.id)}
                onPointerCancel={handlePointerCancel}
              >
                <div className="board-node-topline">
                  <span className="board-suspect-badge">{suspect.initials}</span>
                  <span className="board-node-tag">SUSPECT</span>
                  <button
                    type="button"
                    className={`board-pin${isArmed ? ' is-active' : ''}`}
                    aria-label={`Connect ${suspect.name}`}
                    title="Drag or tap to connect"
                    onPointerDown={(event) => handlePinPointerDown(event, suspect.id)}
                    onPointerMove={handlePinPointerMove}
                    onPointerUp={(event) => handlePinPointerUp(event, suspect.id)}
                    onPointerCancel={handlePointerCancel}
                  >
                    <Link2 size={11} aria-hidden="true" />
                  </button>
                </div>
                <strong className="board-node-title">{suspect.name}</strong>
                <small className="board-node-meta">{suspect.role}</small>
              </article>
            )
          })}

          {discovered.map((item) => {
            const position = boardPositions[item.id]
            const isDragging = nodeDrag?.nodeId === item.id && nodeDrag.moved
            const isArmed = armedNodeId === item.id || linkDrag?.fromId === item.id
            const isDropTarget = linkDrag?.hoveredTargetId === item.id
            const evidenceSnippet = EVIDENCE_BY_ID[item.id].category
            return (
              <article
                key={item.id}
                data-board-node-id={item.id}
                className={`board-node board-node--evidence${isDragging ? ' is-dragging' : ''}${isArmed ? ' is-armed' : ''}${isDropTarget ? ' is-drop-target' : ''}`}
                style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
                onPointerDown={(event) => handleNodePointerDown(event, item.id)}
                onPointerMove={handleNodePointerMove}
                onPointerUp={(event) => handleNodePointerUp(event, item.id)}
                onPointerCancel={handlePointerCancel}
              >
                <div className="board-node-topline">
                  <span className="board-evidence-id">{item.id}</span>
                  <button
                    type="button"
                    className="board-inspect-button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onReview(item.id)
                    }}
                    aria-label={`Inspect ${item.title}`}
                  >
                    INSPECT <ArrowUpRight size={11} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`board-pin${isArmed ? ' is-active' : ''}`}
                    aria-label={`Connect ${item.id} ${item.title}`}
                    title="Drag or tap to connect"
                    onPointerDown={(event) => handlePinPointerDown(event, item.id)}
                    onPointerMove={handlePinPointerMove}
                    onPointerUp={(event) => handlePinPointerUp(event, item.id)}
                    onPointerCancel={handlePointerCancel}
                  >
                    <Link2 size={11} aria-hidden="true" />
                  </button>
                </div>
                <strong className="board-node-title">{item.title}</strong>
                <small className="board-node-meta">{evidenceSnippet}</small>
              </article>
            )
          })}

          {discovered.length === 0 && (
            <div className="board-empty-hint">
              Explore the apartment with WASD / Arrows and press E near evidence to pin records here.
            </div>
          )}
        </div>

        <footer className="board-footer">
          {onOpenTimeline ? (
            <div className={`board-timeline-gate${remainingEvidence === 0 && unlockedDeductions.size === CANONICAL_DEDUCTIONS.length ? ' is-unlocked' : ''}`}>
              <div>
                <span className="timeline-board-kicker">NEXT ANALYTICAL STEP</span>
                {remainingEvidence > 0 ? (
                  <p>
                    <strong>SEARCH THE APARTMENT</strong> — {remainingEvidence} evidence {remainingEvidence === 1 ? 'record remains' : 'records remain'} to examine.
                  </p>
                ) : unlockedDeductions.size < CANONICAL_DEDUCTIONS.length ? (
                  <p>
                    <strong>BUILD THE CASE</strong> — establish {CANONICAL_DEDUCTIONS.length - unlockedDeductions.size} remaining board {CANONICAL_DEDUCTIONS.length - unlockedDeductions.size === 1 ? 'deduction' : 'deductions'} before reconstructing the night.
                  </p>
                ) : (
                  <p>
                    <strong>THREE DEDUCTIONS ESTABLISHED</strong> — Reconstruct the night from your collected records.
                  </p>
                )}
              </div>
              {remainingEvidence === 0 && unlockedDeductions.size === CANONICAL_DEDUCTIONS.length && (
                <button type="button" className="timeline-unlock-button" onClick={onOpenTimeline}>
                  RECONSTRUCT THE NIGHT <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div className="board-footer-note">
              <span>THE 11:47 INCIDENT</span>
              <span>DRAG CARDS TO ORGANIZE · DRAG PIN TO PIN TO LINK</span>
            </div>
          )}
        </footer>
      </section>
    </div>
  )
}

export default EvidenceCollection
