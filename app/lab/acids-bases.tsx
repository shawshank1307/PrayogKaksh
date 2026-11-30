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

interface SampleSolution {
  id: string;
  nameEn: string;
  nameHi: string;
  pH: number;
  liquidColor: string;
  natureEn: 'Strong Acid' | 'Weak Acid' | 'Neutral' | 'Weak Base' | 'Strong Base';
  natureHi: string;
}

interface IndicatorDef {
  id: 'blue-litmus' | 'red-litmus' | 'turmeric' | 'phenolphthalein';
  nameEn: string;
  nameHi: string;
  initialColor: string;
}

interface ChemObservation {
  id: number;
  sample: string;
  indicator: string;
  resultColorLabel: string;
  pH: number;
  nature: string;
}

const SOLUTIONS: SampleSolution[] = [
  { id: 'hcl', nameEn: 'Dilute HCl', nameHi: 'तनु HCl', pH: 1.5, liquidColor: '#E0F2FE', natureEn: 'Strong Acid', natureHi: 'प्रबल अम्ल' },
  { id: 'lemon', nameEn: 'Lemon Juice', nameHi: 'नींबू का रस', pH: 2.4, liquidColor: '#FEF9C3', natureEn: 'Weak Acid', natureHi: 'दुर्बल अम्ल' },
  { id: 'vinegar', nameEn: 'Vinegar', nameHi: 'सिरका', pH: 3.1, liquidColor: '#FEF3C7', natureEn: 'Weak Acid', natureHi: 'दुर्बल अम्ल' },
  { id: 'water', nameEn: 'Distilled Water', nameHi: 'आसुत जल', pH: 7.0, liquidColor: '#DBEAFE', natureEn: 'Neutral', natureHi: 'उदासीन' },
  { id: 'baking-soda', nameEn: 'Baking Soda', nameHi: 'बेकिंग सोडा', pH: 8.6, liquidColor: '#E0E7FF', natureEn: 'Weak Base', natureHi: 'दुर्बल क्षार' },
  { id: 'soap', nameEn: 'Soap Solution', nameHi: 'साबुन का घोल', pH: 10.2, liquidColor: '#ECFDF5', natureEn: 'Weak Base', natureHi: 'दुर्बल क्षार' },
  { id: 'naoh', nameEn: 'Dilute NaOH', nameHi: 'तनु NaOH', pH: 13.0, liquidColor: '#F3E8FF', natureEn: 'Strong Base', natureHi: 'प्रबल क्षार' },
];

const INDICATORS: IndicatorDef[] = [
  { id: 'blue-litmus', nameEn: 'Blue Litmus', nameHi: 'नीला लिटमस', initialColor: '#2563EB' },
  { id: 'red-litmus', nameEn: 'Red Litmus', nameHi: 'लाल लिटमस', initialColor: '#DC2626' },
  { id: 'turmeric', nameEn: 'Turmeric Paper', nameHi: 'हल्दी पत्र', initialColor: '#FACC15' },
  { id: 'phenolphthalein', nameEn: 'Phenolphthalein', nameHi: 'फिनॉफ्थेलिन', initialColor: '#E2E8F0' },
];

function evaluateReaction(sample: SampleSolution, indicator: IndicatorDef, isHindi: boolean) {
  const isAcid = sample.pH < 6.8;
  const isBase = sample.pH > 7.2;

  if (indicator.id === 'blue-litmus') {
    if (isAcid) {
      return {
        hex: '#EF4444',
        label: isHindi ? 'नीला → लाल (अम्लीय)' : 'Blue → Red (Acidic)',
      };
    }
    return {
      hex: '#2563EB',
      label: isHindi ? 'नीला ही रहता है (कोई परिवर्तन नहीं)' : 'Remains Blue (No change)',
    };
  }

  if (indicator.id === 'red-litmus') {
    if (isBase) {
      return {
        hex: '#2563EB',
        label: isHindi ? 'लाल → नीला (क्षारीय)' : 'Red → Blue (Basic)',
      };
    }
    return {
      hex: '#DC2626',
      label: isHindi ? 'लाल ही रहता है (कोई परिवर्तन नहीं)' : 'Remains Red (No change)',
    };
  }

  if (indicator.id === 'turmeric') {
    if (isBase) {
      return {
        hex: '#B91C1C',
        label: isHindi ? 'पीला → लाल-भूरा (क्षार)' : 'Yellow → Reddish-Brown (Base)',
      };
    }
    return {
      hex: '#FACC15',
      label: isHindi ? 'पीला ही रहता है' : 'Remains Yellow',
    };
  }

  // Phenolphthalein
  if (isBase) {
    return {
      hex: '#EC4899',
      label: isHindi ? 'रंगहीन → गुलाबी (क्षार)' : 'Colorless → Pink/Magenta (Base)',
    };
  }
  return {
    hex: sample.liquidColor,
    label: isHindi ? 'रंगहीन रहता है (अम्ल/उदासीन)' : 'Remains Colorless (Acid/Neutral)',
  };
}

export default function AcidsBasesScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { language } = useLanguage();
  const isHindi = language === 'hi';
  const { markLabAccessed, recordObservation, recordQuizResult } = useLabProgress();

  const [selectedSample, setSelectedSample] = useState<SampleSolution>(SOLUTIONS[1]);
  const [selectedIndicator, setSelectedIndicator] = useState<IndicatorDef>(INDICATORS[0]);
  const [isTested, setIsTested] = useState<boolean>(true);
  const [isChatbotOpen, setIsChatbotOpen] = useState<boolean>(false);
  const obsCounter = useRef(2);
  const [observations, setObservations] = useState<ChemObservation[]>([
    { id: 1, sample: 'Lemon Juice', indicator: 'Blue Litmus', resultColorLabel: 'Blue → Red', pH: 2.4, nature: 'Weak Acid' },
  ]);

  useEffect(() => {
    markLabAccessed('acids-bases');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reaction = useMemo(
    () => evaluateReaction(selectedSample, selectedIndicator, isHindi),
    [selectedSample, selectedIndicator, isHindi]
  );

  const handleSelectSample = (s: SampleSolution) => {
    setSelectedSample(s);
    setIsTested(false);
  };

  const handleSelectIndicator = (ind: IndicatorDef) => {
    setSelectedIndicator(ind);
    setIsTested(false);
  };

  const handleDipOrAdd = () => {
    setIsTested(true);
  };

  const handleLogObservation = () => {
    if (!isTested) setIsTested(true);
    const id = obsCounter.current++;
    const sampleName = isHindi ? selectedSample.nameHi : selectedSample.nameEn;
    const indName = isHindi ? selectedIndicator.nameHi : selectedIndicator.nameEn;
    const nature = isHindi ? selectedSample.natureHi : selectedSample.natureEn;
    const shortRes = reaction.label.split('(')[0].trim();

    setObservations((prev) => [
      { id, sample: sampleName, indicator: indName, resultColorLabel: shortRes, pH: selectedSample.pH, nature },
      ...prev,
    ].slice(0, 8));

    recordObservation(
      'acids-bases',
      `${sampleName} (pH ${selectedSample.pH}) + ${indName} → ${shortRes} (${nature})`
    );
  };

  const quizQuestions: QuizQuestion[] = useMemo(
    () => [
      {
        question: isHindi
          ? 'नीला लिटमस पत्र अम्लीय विलयन में किस रंग का हो जाता है?'
          : 'What color does blue litmus paper turn when dipped into an acidic solution?',
        options: isHindi
          ? ['लाल (Red)', 'हरा (Green)', 'पीला (Yellow)', 'नीला ही रहता है']
          : ['Red', 'Green', 'Yellow', 'Remains Blue'],
        correctIndex: 0,
        explanation: isHindi
          ? 'अम्ल नीले लिटमस को लाल कर देते हैं।'
          : 'Acids turn blue litmus paper red.',
      },
      {
        question: isHindi
          ? 'फिनॉफ्थेलिन सूचक क्षारीय विलयन (जैसे NaOH) में कौन-सा रंग देता है?'
          : 'What color does phenolphthalein turn in a basic solution like NaOH?',
        options: isHindi
          ? ['गुलाबी (Pink)', 'रंगहीन', 'नीला', 'पीला']
          : ['Pink / Magenta', 'Colorless', 'Blue', 'Yellow'],
        correctIndex: 0,
        explanation: isHindi
          ? 'क्षारीय माध्यम में फिनॉफ्थेलिन गुलाबी रंग देता है।'
          : 'Phenolphthalein acts as a base indicator and turns pink/magenta in alkaline solutions.',
      },
      {
        question: isHindi
          ? 'हल्दी पत्र साबुन के घोल में लाल-भूरा क्यों हो जाता है?'
          : 'Why does turmeric paper turn reddish-brown when tested with soap solution?',
        options: isHindi
          ? ['साबुन की प्रकृति क्षारीय होती है', 'साबुन प्रबल अम्ल है', 'साबुन उदासीन है', 'तापमान के कारण']
          : ['Soap solution is basic (alkaline)', 'Soap is a strong acid', 'Soap is neutral', 'Due to temperature'],
        correctIndex: 0,
        explanation: isHindi
          ? 'हल्दी एक प्राकृतिक सूचक है जो क्षार के संपर्क में लाल-भूरा रंग देती है।'
          : 'Turmeric is a natural pH indicator that turns reddish-brown in basic solutions.',
      },
    ],
    [isHindi]
  );

  const beakerFillColor =
    isTested && selectedIndicator.id === 'phenolphthalein' && selectedSample.pH > 7.2
      ? '#F472B6'
      : selectedSample.liquidColor;

  const stripColor = isTested ? reaction.hex : selectedIndicator.initialColor;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={[styles.backText, { color: theme.text, fontFamily: getFontFamily('medium', isHindi) }]}>
              {isHindi ? 'वापस' : 'Back'}
            </Text>
          </TouchableOpacity>
          <Badge label={isHindi ? 'रसायन विज्ञान सिम्युलेटर' : 'Chemistry Simulator'} variant="warning" />
        </View>

        <Text style={[styles.title, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
          {isHindi ? 'अम्ल, क्षार एवं सूचक वर्चुअल लैब' : 'Acids, Bases & Indicators Lab'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: getFontFamily('regular', isHindi) }]}>
          {isHindi
            ? 'विलयन और सूचक चुनें, फिर रंग परिवर्तन और pH मान देखने के लिए परीक्षण करें।'
            : 'Choose a test solution and indicator, then run the test to observe color change and pH.'}
        </Text>

        {/* Interactive SVG Chemistry Bench */}
        <View style={[styles.benchCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Svg width="100%" height="200" viewBox="0 0 300 200">
            {/* Lab bench surface */}
            <Rect x="16" y="176" width="268" height="10" rx="4" fill={isDark ? '#334155' : '#CBD5E1'} />

            {/* Beaker liquid */}
            <Rect x="95" y="96" width="110" height="76" rx="8" fill={beakerFillColor} />
            {/* Beaker glass outline */}
            <Path
              d="M 92 60 L 92 168 Q 92 176 100 176 L 200 176 Q 208 176 208 168 L 208 60"
              stroke={isDark ? '#94A3B8' : '#475569'}
              strokeWidth="3"
              fill="none"
            />
            {/* Graduations */}
            <Line x1="96" y1="115" x2="108" y2="115" stroke="#64748B" strokeWidth="1.5" />
            <Line x1="96" y1="138" x2="108" y2="138" stroke="#64748B" strokeWidth="1.5" />

            {/* Indicator Strip or Dropper */}
            {selectedIndicator.id === 'phenolphthalein' ? (
              <>
                <Rect x="144" y="24" width="12" height="34" rx="4" fill="#94A3B8" />
                <Path d="M 146 58 L 154 58 L 150 74 Z" fill="#CBD5E1" />
                {isTested && <Circle cx="150" cy="88" r="5" fill="#EC4899" />}
              </>
            ) : (
              <Rect
                x="141"
                y={isTested ? 58 : 22}
                width="18"
                height="78"
                rx="3"
                fill={stripColor}
                stroke={isDark ? '#E2E8F0' : '#334155'}
                strokeWidth="1.2"
              />
            )}

            {/* Solution & pH labels */}
            <SvgText x="150" y="158" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="700">
              {isHindi ? selectedSample.nameHi : selectedSample.nameEn}
            </SvgText>
            <SvgText x="255" y="45" textAnchor="middle" fill={theme.tint} fontSize="15" fontWeight="800">
              {isTested ? `pH ${selectedSample.pH.toFixed(1)}` : 'pH ?'}
            </SvgText>
            <SvgText x="255" y="62" textAnchor="middle" fill={theme.textMuted} fontSize="10">
              {isTested ? (isHindi ? selectedSample.natureHi : selectedSample.natureEn) : (isHindi ? 'परीक्षण बाकी' : 'Not tested')}
            </SvgText>
          </Svg>

          {/* Result Banner */}
          <View
            style={[
              styles.resultBanner,
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: isTested ? reaction.hex : theme.border,
              },
            ]}>
            <View style={[styles.swatchDot, { backgroundColor: isTested ? reaction.hex : selectedIndicator.initialColor }]} />
            <Text style={[styles.resultText, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
              {isTested
                ? reaction.label
                : isHindi
                  ? 'परीक्षण चलाने के लिए नीचे बटन दबाएँ'
                  : 'Tap "Run Test" below to dip indicator'}
            </Text>
          </View>

          <TouchableOpacity style={[styles.testBtn, { backgroundColor: theme.primary }]} onPress={handleDipOrAdd}>
            <Ionicons name="flask" size={17} color={BrandColors.white} />
            <Text style={[styles.testBtnText, { fontFamily: getFontFamily('bold', isHindi) }]}>
              {isHindi ? 'सूचक परीक्षण करें' : 'Run Indicator Test'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Select Solution */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
            {isHindi ? '1. परीक्षण विलयन चुनें' : '1. Select Test Solution'}
          </Text>
          <View style={styles.chipWrap}>
            {SOLUTIONS.map((sol) => {
              const active = sol.id === selectedSample.id;
              return (
                <TouchableOpacity
                  key={sol.id}
                  style={[
                    styles.choiceChip,
                    { backgroundColor: active ? theme.primary : theme.cardAlt, borderColor: active ? theme.primary : theme.border },
                  ]}
                  onPress={() => handleSelectSample(sol)}>
                  <Text style={[styles.choiceChipText, { color: active ? BrandColors.white : theme.textSecondary }]}>
                    {isHindi ? sol.nameHi : sol.nameEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { color: theme.text, marginTop: 10, fontFamily: getFontFamily('bold', isHindi) }]}>
            {isHindi ? '2. सूचक (Indicator) चुनें' : '2. Select Indicator'}
          </Text>
          <View style={styles.chipWrap}>
            {INDICATORS.map((ind) => {
              const active = ind.id === selectedIndicator.id;
              return (
                <TouchableOpacity
                  key={ind.id}
                  style={[
                    styles.choiceChip,
                    { backgroundColor: active ? BrandColors.purple : theme.cardAlt, borderColor: active ? BrandColors.purple : theme.border },
                  ]}
                  onPress={() => handleSelectIndicator(ind)}>
                  <Text style={[styles.choiceChipText, { color: active ? BrandColors.white : theme.textSecondary }]}>
                    {isHindi ? ind.nameHi : ind.nameEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Observation Log */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.logHeaderRow}>
            <Text style={[styles.sectionLabel, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
              {isHindi ? 'प्रेक्षण तालिका' : 'Observation Table'}
            </Text>
            <TouchableOpacity style={[styles.logBtn, { backgroundColor: BrandColors.emerald }]} onPress={handleLogObservation}>
              <Ionicons name="add-circle" size={16} color={BrandColors.white} />
              <Text style={styles.logBtnText}>{isHindi ? 'नोट करें' : 'Log Result'}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.tableHeader, { backgroundColor: theme.cardAlt }]}>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>{isHindi ? 'विलयन' : 'Sample'}</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>{isHindi ? 'सूचक' : 'Indicator'}</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>pH</Text>
            <Text style={[styles.col, styles.colHead, { color: theme.textSecondary }]}>{isHindi ? 'निष्कर्ष' : 'Nature'}</Text>
          </View>
          {observations.map((obs) => (
            <View key={obs.id} style={[styles.tableRow, { borderBottomColor: theme.borderSubtle }]}>
              <Text style={[styles.col, { color: theme.text }]} numberOfLines={1}>{obs.sample}</Text>
              <Text style={[styles.col, { color: theme.textSecondary }]} numberOfLines={1}>{obs.indicator}</Text>
              <Text style={[styles.col, { color: theme.tint, fontWeight: '700' }]}>{obs.pH}</Text>
              <Text style={[styles.col, { color: BrandColors.emerald, fontWeight: '700' }]} numberOfLines={1}>{obs.nature}</Text>
            </View>
          ))}
        </View>

        <ExperimentKnowledgeCheck
          questions={quizQuestions}
          onComplete={(score) => recordQuizResult('acids-bases', score, quizQuestions.length)}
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
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 15 },
  title: { fontSize: 22, marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  benchCard: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14 },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    marginTop: 8,
    marginBottom: 10,
  },
  swatchDot: { width: 16, height: 16, borderRadius: 8 },
  resultText: { flex: 1, fontSize: 13 },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 10,
  },
  testBtnText: { color: BrandColors.white, fontSize: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14 },
  sectionLabel: { fontSize: 14, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 18, borderWidth: 1 },
  choiceChipText: { fontSize: 12, fontWeight: '600' },
  logHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  logBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 9 },
  logBtnText: { color: BrandColors.white, fontSize: 12, fontWeight: '700' },
  tableHeader: { flexDirection: 'row', paddingVertical: 8, borderRadius: 8, marginBottom: 4 },
  tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1 },
  col: { flex: 1, textAlign: 'center', fontSize: 11.5 },
  colHead: { fontWeight: '700', fontSize: 11 },
});
