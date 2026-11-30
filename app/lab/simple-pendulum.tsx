import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { BrandColors } from '@/constants/Colors';
import { Badge } from '@/src/components/Badge';
import { ExperimentKnowledgeCheck, QuizQuestion } from '@/src/components/ExperimentKnowledgeCheck';
import { ChatbotFab } from '@/src/components/ChatbotFab';
import { ChatbotModal } from '@/src/components/ChatbotModal';
import { useTheme } from '@/src/context/ThemeContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { useLabProgress } from '@/src/context/LabProgressContext';
import { getFontFamily } from '@/constants/Typography';

interface PendulumObservation {
  id: number;
  lengthM: number;
  gravity: number;
  massG: number;
  periodSec: number;
  periodSq: number;
}

const GRAVITY_PRESETS = [
  { key: 'earth', labelEn: 'Earth (9.8)', labelHi: 'पृथ्वी (9.8)', g: 9.8 },
  { key: 'moon', labelEn: 'Moon (1.62)', labelHi: 'चंद्रमा (1.62)', g: 1.62 },
  { key: 'mars', labelEn: 'Mars (3.71)', labelHi: 'मंगल (3.71)', g: 3.71 },
];

export default function SimplePendulumScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { language } = useLanguage();
  const isHindi = language === 'hi';
  const { markLabAccessed, recordObservation, recordQuizResult } = useLabProgress();

  const [lengthM, setLengthM] = useState<number>(1.0);
  const [gravity, setGravity] = useState<number>(9.8);
  const [massG, setMassG] = useState<number>(50);
  const [isSwinging, setIsSwinging] = useState<boolean>(true);
  const [phaseRad, setPhaseRad] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [oscillations, setOscillations] = useState<number>(0);
  const [isChatbotOpen, setIsChatbotOpen] = useState<boolean>(false);

  const obsCounter = useRef(3);
  const [observations, setObservations] = useState<PendulumObservation[]>([
    { id: 1, lengthM: 0.5, gravity: 9.8, massG: 50, periodSec: 1.42, periodSq: 2.01 },
    { id: 2, lengthM: 1.0, gravity: 9.8, massG: 50, periodSec: 2.01, periodSq: 4.03 },
  ]);

  useEffect(() => {
    markLabAccessed('simple-pendulum');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // T = 2 * pi * sqrt(L / g)
  const timePeriod = useMemo(() => 2 * Math.PI * Math.sqrt(lengthM / gravity), [lengthM, gravity]);
  const timePeriodSq = useMemo(() => timePeriod * timePeriod, [timePeriod]);

  // Smooth SHM swing timer
  useEffect(() => {
    if (!isSwinging) return;
    let lastTs = Date.now();
    let totalElapsed = elapsedSec;
    let currentPhase = phaseRad;

    const timer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      totalElapsed += dt;
      const omega = (2 * Math.PI) / timePeriod;
      currentPhase += omega * dt;
      setElapsedSec(totalElapsed);
      setPhaseRad(currentPhase);
      setOscillations(Math.floor(totalElapsed / timePeriod));
    }, 33);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSwinging, timePeriod]);

  // Visual geometry
  const pivotX = 155;
  const pivotY = 22;
  const maxAngleDeg = 22;
  const angleRad = ((maxAngleDeg * Math.PI) / 180) * Math.sin(phaseRad);
  const visualLength = 65 + (lengthM - 0.2) * (105 / 1.8);
  const bobX = pivotX + visualLength * Math.sin(angleRad);
  const bobY = pivotY + visualLength * Math.cos(angleRad);
  const bobRadius = 11 + ((massG - 20) / 80) * 7;

  const handleAdjustLength = (delta: number) => {
    setLengthM((prev) => {
      const next = Math.round((prev + delta) * 10) / 10;
      return Math.max(0.2, Math.min(2.0, next));
    });
  };

  const handleResetTimer = () => {
    setElapsedSec(0);
    setPhaseRad(0);
    setOscillations(0);
  };

  const handleLogObservation = () => {
    const id = obsCounter.current++;
    const p = Number(timePeriod.toFixed(2));
    const p2 = Number(timePeriodSq.toFixed(2));
    const entry: PendulumObservation = {
      id,
      lengthM,
      gravity,
      massG,
      periodSec: p,
      periodSq: p2,
    };
    setObservations((prev) => [entry, ...prev].slice(0, 8));
    recordObservation(
      'simple-pendulum',
      `L=${lengthM.toFixed(1)}m, g=${gravity}m/s², m=${massG}g → T=${p}s, T²=${p2}s²`
    );
  };

  const quizQuestions: QuizQuestion[] = useMemo(
    () => [
      {
        question: isHindi
          ? 'यदि सरल लोलक की लंबाई 4 गुना कर दी जाए, तो आवर्तकाल (T) पर क्या प्रभाव पड़ेगा?'
          : 'If the length of a simple pendulum is increased 4 times, what happens to its time period (T)?',
        options: isHindi
          ? ['आवर्तकाल 2 गुना हो जाएगा', 'आवर्तकाल 4 गुना हो जाएगा', 'आवर्तकाल आधा हो जाएगा', 'कोई परिवर्तन नहीं']
          : ['Time period doubles (2×)', 'Time period quadruples (4×)', 'Time period is halved', 'No change'],
        correctIndex: 0,
        explanation: isHindi
          ? 'T = 2π√(L/g) के अनुसार T ∝ √L। इसलिए √4 = 2 गुना।'
          : 'From T = 2π√(L/g), T is proportional to √L, so √4 = 2×.',
      },
      {
        question: isHindi
          ? 'क्या छोटे कोणों के लिए बॉब का द्रव्यमान (Mass) आवर्तकाल बदलता है?'
          : 'Does changing the bob mass change the time period for small oscillation angles?',
        options: isHindi
          ? ['नहीं, T द्रव्यमान से स्वतंत्र है', 'हाँ, भारी बॉब तेज़ चलता है', 'हाँ, हल्का बॉब तेज़ चलता है', 'केवल चंद्रमा पर']
          : ['No, T is independent of bob mass', 'Yes, heavier bobs swing faster', 'Yes, lighter bobs swing faster', 'Only on the Moon'],
        correctIndex: 0,
        explanation: isHindi
          ? 'सूत्र T = 2π√(L/g) में द्रव्यमान (m) शामिल नहीं है।'
          : 'Mass (m) does not appear in T = 2π√(L/g). You can verify this with the Mass buttons above.',
      },
      {
        question: isHindi
          ? 'L बनाम T² ग्राफ किस आकृति का होता है?'
          : 'What is the shape of the Length (L) versus T² graph?',
        options: isHindi
          ? ['मूल बिंदु से जाने वाली सीधी रेखा', 'परवलय (Parabola)', 'क्षैतिज रेखा', 'वृत्त']
          : ['Straight line through the origin', 'Parabola', 'Horizontal line', 'Circle'],
        correctIndex: 0,
        explanation: isHindi
          ? 'चूँकि T² = (4π²/g) · L, इसलिए L और T² परस्पर समानुपाती हैं।'
          : 'Since T² = (4π²/g) · L, T² is directly proportional to L, yielding a straight line through origin.',
      },
    ],
    [isHindi]
  );

  // Graph plotting coordinates for L vs T^2
  const sortedForGraph = useMemo(
    () => [...observations].sort((a, b) => a.lengthM - b.lengthM),
    [observations]
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={[styles.backText, { color: theme.text, fontFamily: getFontFamily('medium', isHindi) }]}>
              {isHindi ? 'वापस' : 'Back'}
            </Text>
          </TouchableOpacity>
          <Badge label={isHindi ? 'भौतिकी सिम्युलेटर' : 'Physics Simulator'} variant="primary" />
        </View>

        <Text style={[styles.title, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
          {isHindi ? 'सरल लोलक एवं आवर्तकाल प्रयोग' : 'Simple Pendulum & Time Period'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: getFontFamily('regular', isHindi) }]}>
          {isHindi
            ? 'लंबाई (L), गुरुत्व (g) और द्रव्यमान बदलकर T = 2π√(L/g) सत्यापित करें।'
            : 'Vary length (L), gravity (g), and bob mass to verify T = 2π√(L/g) in real time.'}
        </Text>

        {/* Interactive SVG Pendulum Apparatus */}
        <View style={[styles.canvasCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Svg width="100%" height="235" viewBox="0 0 310 235">
            {/* Stand & clamp */}
            <Rect x="75" y="14" width="160" height="8" rx="4" fill={isDark ? '#475569' : '#334155'} />
            <Circle cx={pivotX} cy={pivotY} r="4.5" fill={BrandColors.amber} />

            {/* Vertical equilibrium dashed guide */}
            <Line
              x1={pivotX}
              y1={pivotY}
              x2={pivotX}
              y2={215}
              stroke={isDark ? '#334155' : '#CBD5E1'}
              strokeWidth="1.5"
              strokeDasharray="4,4"
            />

            {/* Arc guide */}
            <Path
              d={`M ${pivotX - 75} ${pivotY + 135} Q ${pivotX} ${pivotY + 160} ${pivotX + 75} ${pivotY + 135}`}
              stroke={isDark ? '#1E293B' : '#E2E8F0'}
              strokeWidth="1.5"
              fill="none"
            />

            {/* String */}
            <Line x1={pivotX} y1={pivotY} x2={bobX} y2={bobY} stroke={theme.tint} strokeWidth="2.5" />

            {/* Pendulum Bob */}
            <Circle cx={bobX} cy={bobY} r={bobRadius} fill={BrandColors.indigo} />
            <Circle cx={bobX - 3} cy={bobY - 3} r={bobRadius * 0.28} fill="#A5B4FC" />

            {/* Live Length Annotation */}
            <SvgText
              x="16"
              y="46"
              fill={theme.textSecondary}
              fontSize="11"
              fontWeight="600">
              {`L = ${lengthM.toFixed(1)} m`}
            </SvgText>
            <SvgText
              x="16"
              y="62"
              fill={theme.textMuted}
              fontSize="10">
              {`g = ${gravity} m/s²`}
            </SvgText>
            <SvgText
              x="16"
              y="77"
              fill={theme.textMuted}
              fontSize="10">
              {`m = ${massG} g`}
            </SvgText>

            {/* Stopwatch Badge */}
            <Rect
              x="212"
              y="32"
              width="86"
              height="44"
              rx="8"
              fill={isDark ? '#1E293B' : '#EEF2FF'}
              stroke={theme.primaryBorder}
              strokeWidth="1"
            />
            <SvgText x="255" y="50" textAnchor="middle" fill={theme.tint} fontSize="13" fontWeight="700">
              {`${elapsedSec.toFixed(1)}s`}
            </SvgText>
            <SvgText x="255" y="66" textAnchor="middle" fill={theme.textMuted} fontSize="9.5">
              {`${oscillations} osc`}
            </SvgText>
          </Svg>

          {/* Timer Controls */}
          <View style={styles.simActionRow}>
            <TouchableOpacity
              style={[styles.simBtn, { backgroundColor: isSwinging ? BrandColors.amber : theme.primary }]}
              onPress={() => setIsSwinging((prev) => !prev)}>
              <Ionicons name={isSwinging ? 'pause' : 'play'} size={16} color={BrandColors.white} />
              <Text style={[styles.simBtnText, { fontFamily: getFontFamily('bold', isHindi) }]}>
                {isSwinging ? (isHindi ? 'रोकें' : 'Pause') : (isHindi ? 'शुरू करें' : 'Swing')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.simBtnSecondary, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}
              onPress={handleResetTimer}>
              <Ionicons name="refresh" size={16} color={theme.text} />
              <Text style={[styles.simBtnSecondaryText, { color: theme.text, fontFamily: getFontFamily('semiBold', isHindi) }]}>
                {isHindi ? 'रीसेट' : 'Reset Timer'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Live Telemetry Readout */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
              {isHindi ? 'आवर्तकाल (T)' : 'Time Period (T)'}
            </Text>
            <Text style={[styles.metricValue, { color: theme.tint }]}>{timePeriod.toFixed(2)} s</Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>T²</Text>
            <Text style={[styles.metricValue, { color: BrandColors.emerald }]}>{timePeriodSq.toFixed(2)} s²</Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
              {isHindi ? 'आवृत्ति (f)' : 'Frequency (f)'}
            </Text>
            <Text style={[styles.metricValue, { color: BrandColors.purple }]}>{(1 / timePeriod).toFixed(2)} Hz</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={[styles.controlCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.controlHeaderRow}>
            <Text style={[styles.controlLabel, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
              {isHindi ? 'धागे की लंबाई (L)' : 'String Length (L)'}
            </Text>
            <Text style={[styles.controlVal, { color: theme.tint }]}>{lengthM.toFixed(1)} m</Text>
          </View>
          <View style={styles.stepperRow}>
            <TouchableOpacity style={[styles.stepBtn, { backgroundColor: theme.cardAlt }]} onPress={() => handleAdjustLength(-0.2)}>
              <Text style={[styles.stepBtnText, { color: theme.text }]}>-0.2 m</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.stepBtn, { backgroundColor: theme.cardAlt }]} onPress={() => handleAdjustLength(-0.1)}>
              <Text style={[styles.stepBtnText, { color: theme.text }]}>-0.1 m</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.stepBtn, { backgroundColor: theme.cardAlt }]} onPress={() => handleAdjustLength(0.1)}>
              <Text style={[styles.stepBtnText, { color: theme.text }]}>+0.1 m</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.stepBtn, { backgroundColor: theme.cardAlt }]} onPress={() => handleAdjustLength(0.2)}>
              <Text style={[styles.stepBtnText, { color: theme.text }]}>+0.2 m</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.subControlLabel, { color: theme.textSecondary }]}>
            {isHindi ? 'गुरुत्वीय त्वरण (g)' : 'Gravity Environment (g)'}
          </Text>
          <View style={styles.pillRow}>
            {GRAVITY_PRESETS.map((preset) => {
              const active = gravity === preset.g;
              return (
                <TouchableOpacity
                  key={preset.key}
                  style={[
                    styles.pill,
                    { backgroundColor: active ? theme.primary : theme.cardAlt, borderColor: active ? theme.primary : theme.border },
                  ]}
                  onPress={() => setGravity(preset.g)}>
                  <Text style={[styles.pillText, { color: active ? BrandColors.white : theme.textSecondary }]}>
                    {isHindi ? preset.labelHi : preset.labelEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.subControlLabel, { color: theme.textSecondary }]}>
            {isHindi ? 'बॉब का द्रव्यमान (m) — जाँचें कि T नहीं बदलता' : 'Bob Mass (m) — Verify T stays constant'}
          </Text>
          <View style={styles.pillRow}>
            {[20, 50, 100].map((m) => {
              const active = massG === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.pill,
                    { backgroundColor: active ? BrandColors.purple : theme.cardAlt, borderColor: active ? BrandColors.purple : theme.border },
                  ]}
                  onPress={() => setMassG(m)}>
                  <Text style={[styles.pillText, { color: active ? BrandColors.white : theme.textSecondary }]}>
                    {m} g
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Observation Log & L vs T^2 Graph */}
        <View style={[styles.controlCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.logHeaderRow}>
            <View>
              <Text style={[styles.controlLabel, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                {isHindi ? 'प्रेक्षण तालिका (L बनाम T²)' : 'Observation Log (L vs T²)'}
              </Text>
              <Text style={[styles.logSub, { color: theme.textMuted }]}>
                {isHindi ? 'प्रैक्टिकल फाइल में सहेजने हेतु रीडिंग दर्ज करें' : 'Saved directly to your practical journal'}
              </Text>
            </View>
            <TouchableOpacity style={[styles.logBtn, { backgroundColor: theme.primary }]} onPress={handleLogObservation}>
              <Ionicons name="add-circle" size={16} color={BrandColors.white} />
              <Text style={styles.logBtnText}>{isHindi ? 'दर्ज करें' : 'Log Reading'}</Text>
            </TouchableOpacity>
          </View>

          {/* Mini SVG L vs T^2 Plot */}
          <Svg width="100%" height="120" viewBox="0 0 300 120" style={styles.graphSvg}>
            <Line x1="36" y1="12" x2="36" y2="96" stroke={theme.textMuted} strokeWidth="1.2" />
            <Line x1="36" y1="96" x2="285" y2="96" stroke={theme.textMuted} strokeWidth="1.2" />
            <SvgText x="160" y="114" textAnchor="middle" fill={theme.textMuted} fontSize="9.5">
              Length L (0 → 2.0 m)
            </SvgText>
            <SvgText x="14" y="55" textAnchor="middle" fill={theme.textMuted} fontSize="9.5">
              T²
            </SvgText>
            {sortedForGraph.map((obs, idx) => {
              const cx = 36 + (obs.lengthM / 2.0) * 235;
              const cy = Math.max(16, 96 - Math.min(1, obs.periodSq / 12) * 78);
              const next = sortedForGraph[idx + 1];
              const nx = next ? 36 + (next.lengthM / 2.0) * 235 : null;
              const ny = next ? Math.max(16, 96 - Math.min(1, next.periodSq / 12) * 78) : null;
              return (
                <React.Fragment key={obs.id}>
                  {nx !== null && ny !== null && (
                    <Line x1={cx} y1={cy} x2={nx} y2={ny} stroke={BrandColors.emerald} strokeWidth="1.8" />
                  )}
                  <Circle cx={cx} cy={cy} r="4" fill={theme.tint} />
                </React.Fragment>
              );
            })}
          </Svg>

          {/* Table */}
          <View style={[styles.tableHeader, { backgroundColor: theme.cardAlt }]}>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>L (m)</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>g</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>T (s)</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>T² (s²)</Text>
          </View>
          {observations.map((obs) => (
            <View key={obs.id} style={[styles.tableRow, { borderBottomColor: theme.borderSubtle }]}>
              <Text style={[styles.col, { color: theme.text }]}>{obs.lengthM.toFixed(1)}</Text>
              <Text style={[styles.col, { color: theme.text }]}>{obs.gravity}</Text>
              <Text style={[styles.col, { color: theme.tint, fontWeight: '700' }]}>{obs.periodSec}</Text>
              <Text style={[styles.col, { color: BrandColors.emerald, fontWeight: '700' }]}>{obs.periodSq}</Text>
            </View>
          ))}
        </View>

        <ExperimentKnowledgeCheck
          questions={quizQuestions}
          onComplete={(score) => recordQuizResult('simple-pendulum', score, quizQuestions.length)}
        />
      </ScrollView>

      <ChatbotFab onPress={() => setIsChatbotOpen(true)} bottomOffset={16} />
      <ChatbotModal visible={isChatbotOpen} onClose={() => setIsChatbotOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 84 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 15 },
  title: { fontSize: 22, marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  canvasCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  simActionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  simBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  simBtnText: { color: BrandColors.white, fontSize: 14 },
  simBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  simBtnSecondaryText: { fontSize: 14 },
  metricsGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  metricBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
  },
  metricLabel: { fontSize: 11, marginBottom: 3 },
  metricValue: { fontSize: 16, fontWeight: '800' },
  controlCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  controlHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  controlLabel: { fontSize: 15 },
  controlVal: { fontSize: 16, fontWeight: '800' },
  stepperRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stepBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  stepBtnText: { fontSize: 13, fontWeight: '700' },
  subControlLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 4 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: '600' },
  logHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  logSub: { fontSize: 11, marginTop: 2 },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logBtnText: { color: BrandColors.white, fontSize: 12, fontWeight: '700' },
  graphSvg: { marginBottom: 8 },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  col: { flex: 1, textAlign: 'center', fontSize: 12 },
  colHead: { fontWeight: '700', fontSize: 11 },
});
