import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, StyleSheet, NativeSyntheticEvent, NativeScrollEvent,
} from 'react-native';

const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const PAD = ((VISIBLE_ROWS - 1) / 2) * ITEM_HEIGHT;

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function clampIndex(index: number, max: number): number {
  return Math.max(0, Math.min(max, index));
}

function parseTimeInput(text: string): { hour: number; minute: number } | null {
  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  const snappedMinute = Math.round(minute / 5) * 5;
  return { hour, minute: snappedMinute === 60 ? 55 : snappedMinute };
}

interface WheelColumnProps {
  label: string;
  values: number[];
  selected: number;
  onSelect: (value: number) => void;
  format: (n: number) => string;
}

function WheelColumn({ label, values, selected, onSelect, format }: WheelColumnProps) {
  const scrollRef = useRef<ScrollView>(null);
  const selectedIndex = values.indexOf(selected);

  const scrollToIndex = useCallback(
    (index: number, animated: boolean) => {
      scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated });
    },
    []
  );

  useEffect(() => {
    const idx = selectedIndex >= 0 ? selectedIndex : 0;
    scrollToIndex(idx, false);
  }, [selectedIndex, scrollToIndex]);

  function onScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const index = clampIndex(
      Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT),
      values.length - 1
    );
    if (values[index] !== selected) onSelect(values[index]);
  }

  return (
    <View style={styles.column}>
      <Text style={styles.columnLabel}>{label}</Text>
      <View style={[styles.wheelFrame, { height: WHEEL_HEIGHT }]}>
        <View style={styles.selectionBand} pointerEvents="none" />
        <ScrollView
          ref={scrollRef}
          style={styles.wheelScroll}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          nestedScrollEnabled
          onMomentumScrollEnd={onScrollEnd}
          onScrollEndDrag={onScrollEnd}
          contentContainerStyle={{ paddingVertical: PAD }}
        >
          {values.map((value) => {
            const isSelected = value === selected;
            return (
              <View key={value} style={styles.wheelItem}>
                <Text style={[styles.wheelItemText, isSelected && styles.wheelItemTextActive]}>
                  {format(value)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

interface TimeWheelPickerProps {
  hour: number;
  minute: number;
  onHourChange: (hour: number) => void;
  onMinuteChange: (minute: number) => void;
}

export function TimeWheelPicker({ hour, minute, onHourChange, onMinuteChange }: TimeWheelPickerProps) {
  const formatted = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const [draft, setDraft] = useState(formatted);

  useEffect(() => {
    setDraft(formatted);
  }, [formatted]);

  function commitDraft(text: string) {
    const parsed = parseTimeInput(text);
    if (!parsed) return;
    onHourChange(parsed.hour);
    onMinuteChange(parsed.minute);
    setDraft(
      `${String(parsed.hour).padStart(2, '0')}:${String(parsed.minute).padStart(2, '0')}`
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.wheelsRow}>
        <WheelColumn
          label="שעה"
          values={HOURS}
          selected={hour}
          onSelect={onHourChange}
          format={(n) => String(n).padStart(2, '0')}
        />
        <Text style={styles.colon}>:</Text>
        <WheelColumn
          label="דקות"
          values={MINUTES}
          selected={minute}
          onSelect={onMinuteChange}
          format={(n) => String(n).padStart(2, '0')}
        />
      </View>
      <Text style={styles.typeHint}>או הקלד שעה (למשל 09:30)</Text>
      <TextInput
        style={styles.timeInput}
        value={draft}
        onChangeText={setDraft}
        onBlur={() => commitDraft(draft)}
        onSubmitEditing={() => commitDraft(draft)}
        placeholder="09:30"
        placeholderTextColor="#9ca3af"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        textAlign="center"
        selectTextOnFocus
        returnKeyType="done"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginBottom: 8 },
  wheelsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: 4,
  },
  column: { alignItems: 'center', width: 72 },
  columnLabel: { fontSize: 12, color: '#6b7280', marginBottom: 6 },
  wheelFrame: {
    width: 72,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: '#f9fafb',
  },
  wheelScroll: { zIndex: 1 },
  selectionBand: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: PAD,
    height: ITEM_HEIGHT,
    backgroundColor: '#dbeafe',
    borderRadius: 8,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wheelItemText: { fontSize: 20, color: '#9ca3af', fontVariant: ['tabular-nums'] },
  wheelItemTextActive: { fontSize: 22, fontWeight: '700', color: '#1d4ed8' },
  colon: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: PAD + 8,
    paddingHorizontal: 2,
  },
  typeHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  timeInput: {
    alignSelf: 'center',
    width: 120,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#fff',
  },
});
