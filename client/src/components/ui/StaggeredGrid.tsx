import React, { useMemo, memo, useEffect } from "react";
import {
  Box,
  CircularProgress,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { motion, useReducedMotion } from "framer-motion";
import { useShuffle } from "../../context/ShuffleContext";
import { useColumnCount } from "../../hooks/useColumnCount";
import { useShuffleOrder } from "../../hooks/useShuffleOrder";
import { useInfiniteScroll } from "../../hooks/useInfiniteScroll";
import {
  distributeItemsAcrossColumns,
  distributeByHeight,
} from "../../utils/gridUtils";

interface StaggeredGridProps {
  children: React.ReactNode[];
  gap?: number;
  randomizeOrder?: boolean;
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
  /**
   * Each child's height as a multiple of its width. With it, every card goes
   * into the shortest column, so the wall stays level; without it, cards
   * are dealt into columns in turn.
   */
  itemAspects?: number[];
  /**
   * A full-width piece to set after each run of `breakEvery` cards (the
   * index counts breaks from 0). Return null to skip one.
   */
  renderBreak?: (breakIndex: number) => React.ReactNode;
  breakEvery?: number;
  /** Shown once the last page is in. */
  footer?: React.ReactNode;
}

// One quiet entrance per card as it scrolls into view: a short rise and
// fade, once, with no stagger. A page of 20 no longer takes a beat to
// settle, and cards above the fold are simply there.
const ENTRANCE = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "0px 0px -40px 0px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

const StaggeredGrid: React.FC<StaggeredGridProps> = memo(
  ({
    children,
    gap: gapProp,
    randomizeOrder = false,
    loading = false,
    onLoadMore,
    hasMore = false,
    isLoading = false,
    itemAspects,
    renderBreak,
    breakEvery = 24,
    footer,
  }) => {
    const { shuffleCounter } = useShuffle();
    const reduceMotion = useReducedMotion();
    // Tighter gutters on phones, roomier ones once there's space.
    const isNarrow = useMediaQuery((theme: Theme) =>
      theme.breakpoints.down("sm")
    );
    const gap = gapProp ?? (isNarrow ? 8 : 14);

    const { containerRef, columnCount, refreshColumns } = useColumnCount();

    const { loadMoreRef } = useInfiniteScroll({
      hasMore,
      isLoading,
      onLoadMore,
    });

    const order = useShuffleOrder({
      childrenLength: children.length,
      randomizeOrder,
      shuffleCounter,
    });

    // The wall in runs: each run is laid out on its own, then its break.
    const segments = useMemo(() => {
      const size = renderBreak ? breakEvery : Math.max(order.length, 1);
      const runs: number[][] = [];
      for (let i = 0; i < order.length; i += size) {
        runs.push(order.slice(i, i + size));
      }
      return runs.map((run) =>
        itemAspects
          ? distributeByHeight(run, columnCount, (i) => itemAspects[i] ?? 1)
          : distributeItemsAcrossColumns(run, columnCount)
      );
    }, [order, columnCount, itemAspects, renderBreak, breakEvery]);

    useEffect(() => {
      refreshColumns();
    }, [children.length, refreshColumns]);

    if (!children.length && !loading) {
      return null;
    }

    const entrance = reduceMotion ? {} : ENTRANCE;

    return (
      <Box ref={containerRef} sx={{ width: "100%" }}>
        {segments.map((columns, segmentIndex) => {
          // A break only follows a full run, so one never sits under a
          // half-filled row at the foot of the wall.
          const showBreak =
            !!renderBreak && columns.flat().length === breakEvery;
          return (
            <React.Fragment key={segmentIndex}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
                  gap: `${gap}px`,
                  alignItems: "start",
                  mb: `${gap}px`,
                }}
              >
                {columns.map((column, columnIndex) => (
                  <Box
                    key={columnIndex}
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      gap: `${gap}px`,
                    }}
                  >
                    {column.map((itemIndex) => (
                      <motion.div
                        key={`item-${itemIndex}`}
                        style={{ width: "100%" }}
                        {...entrance}
                      >
                        {children[itemIndex]}
                      </motion.div>
                    ))}
                  </Box>
                ))}
              </Box>
              {showBreak && renderBreak && (
                <motion.div style={{ width: "100%" }} {...entrance}>
                  <Box sx={{ my: { xs: 3, md: 5 } }}>
                    {renderBreak(segmentIndex)}
                  </Box>
                </motion.div>
              )}
            </React.Fragment>
          );
        })}

        {hasMore && (
          <Box
            ref={loadMoreRef}
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              py: 4,
              mt: 2,
              minHeight: 60,
            }}
          >
            {isLoading && (
              <CircularProgress size={24} sx={{ color: "text.secondary" }} />
            )}
          </Box>
        )}
        {!hasMore && !loading && footer}
      </Box>
    );
  }
);

StaggeredGrid.displayName = "StaggeredGrid";

export default StaggeredGrid;
