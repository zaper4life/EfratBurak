import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, StyleSheet, View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ICONS = ['dumbbell', 'arm-flex', 'weight-lifter', 'run-fast', 'heart-pulse'] as const;
const COLORS = ['#2563eb', '#16a34a', '#f97316', '#dc2626', '#7c3aed', '#0891b2'];
const PIECE_COUNT = 24;

interface Piece {
  id: number;
  icon: (typeof ICONS)[number];
  color: string;
  startX: number;
  startY: number;
  driftX: number;
  driftY: number;
  rotate: number;
  size: number;
}

function buildPieces(): Piece[] {
  const { width, height } = Dimensions.get('window');
  const centerX = width / 2;
  const centerY = Math.min(height * 0.58, 460);

  return Array.from({ length: PIECE_COUNT }, (_, id) => {
    const direction = id % 2 === 0 ? -1 : 1;
    const spread = 40 + Math.random() * 150;
    return {
      id,
      icon: ICONS[id % ICONS.length],
      color: COLORS[id % COLORS.length],
      startX: centerX + (Math.random() * 70 - 35),
      startY: centerY + (Math.random() * 30 - 15),
      driftX: direction * spread + (Math.random() * 60 - 30),
      driftY: -160 - Math.random() * 180,
      rotate: direction * (160 + Math.random() * 260),
      size: 18 + Math.random() * 12,
    };
  });
}

export function FitnessConfetti({ burstKey }: { burstKey: number }) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [visible, setVisible] = useState(false);
  const progress = useRef<Animated.Value[]>([]);

  useEffect(() => {
    if (burstKey === 0) return;

    const nextPieces = buildPieces();
    progress.current = nextPieces.map(() => new Animated.Value(0));
    setPieces(nextPieces);
    setVisible(true);

    Animated.stagger(
      8,
      progress.current.map((value) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 1100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    ).start(() => setVisible(false));
  }, [burstKey]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {pieces.map((piece, index) => {
        const value = progress.current[index];
        if (!value) return null;

        return (
          <Animated.View
            key={`${burstKey}_${piece.id}`}
            style={[
              styles.piece,
              {
                left: piece.startX,
                top: piece.startY,
                opacity: value.interpolate({
                  inputRange: [0, 0.12, 0.82, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  {
                    translateX: value.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, piece.driftX],
                    }),
                  },
                  {
                    translateY: value.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, piece.driftY],
                    }),
                  },
                  {
                    rotate: value.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', `${piece.rotate}deg`],
                    }),
                  },
                  {
                    scale: value.interpolate({
                      inputRange: [0, 0.16, 1],
                      outputRange: [0.6, 1.15, 0.9],
                    }),
                  },
                ],
              },
            ]}
          >
            <Icon name={piece.icon} size={piece.size} color={piece.color} />
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  piece: {
    position: 'absolute',
  },
});
