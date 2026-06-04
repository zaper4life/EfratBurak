import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import type { ExerciseWithId } from '@efrat/types';

type Props = {
  exercise?: ExerciseWithId;
  isDone?: boolean;
  size?: number;
};

export function ExerciseMediaIcon({ exercise, isDone = false, size = 44 }: Props) {
  const imageUrl = exercise?.imageUrls?.find(Boolean);
  const videoUrl = exercise?.videoUrl;
  const mediaSize = Math.round(size * 0.68);

  return (
    <View style={[styles.root, { width: size, height: size, borderRadius: size / 2 }]}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={[styles.media, { width: mediaSize, height: mediaSize }]}
          resizeMode="contain"
        />
      ) : videoUrl ? (
        <View style={[styles.media, styles.videoThumb, { width: mediaSize, height: mediaSize }]}>
          <Icon name="play-circle-outline" size={Math.round(mediaSize * 0.55)} color="#2563eb" />
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Icon name="image-outline" size={Math.round(size * 0.48)} color="#93c5fd" />
        </View>
      )}
      <View style={[styles.overlay, isDone && styles.overlayDone]}>
        {isDone ? (
          <Text style={styles.overlayText}>✓</Text>
        ) : (
          <Icon name={videoUrl && !imageUrl ? 'play' : 'arrow-right'} size={14} color="#fff" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#f3f4f6',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  media: {
    borderRadius: 6,
  },
  videoThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayDone: {
    backgroundColor: '#22c55e',
  },
  overlayText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
});
