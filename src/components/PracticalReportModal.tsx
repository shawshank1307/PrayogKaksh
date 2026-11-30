import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/src/context/ThemeContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { useAuth, getDisplayProfile } from '@/src/context/AuthContext';
import { useLabProgress } from '@/src/context/LabProgressContext';
import { getFontFamily } from '@/constants/Typography';

interface PracticalReportModalProps {
  visible: boolean;
  onClose: () => void;
}

export function PracticalReportModal({ visible, onClose }: PracticalReportModalProps) {
  const { theme, isDark } = useTheme();
  const { language } = useLanguage();
  const isHindi = language === 'hi';
  const { user } = useAuth();
  const { records, schoolLicense, getMergedProgressList, getStats } = useLabProgress();

  const profile = getDisplayProfile(user, language);
  const items = getMergedProgressList(language);
  const stats = getStats(language);

  const verificationId = useMemo(() => {
    const raw = `${profile.rollNo}-${stats.completedCount}-${stats.totalObservations}`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash * 31 + raw.charCodeAt(i)) % 999999;
    }
    return `PK-${String(Math.abs(hash)).padStart(6, '0')}`;
  }, [profile.rollNo, stats.completedCount, stats.totalObservations]);

  const buildPlainReport = () => {
    const lines: string[] = [
      '========================================',
      'PRAYOGKAKSH — STUDENT PRACTICAL RECORD',
      '========================================',
      `Student Name : ${profile.name}`,
      `Roll Number  : ${profile.rollNo}`,
      `Institution  : ${schoolLicense.isActivated ? schoolLicense.schoolName : profile.college}`,
      `Department   : ${profile.department}`,
      `License Tier : ${schoolLicense.plan}${schoolLicense.isActivated ? ` (${schoolLicense.code})` : ''}`,
      `Verify Code  : ${verificationId}`,
      `Generated    : ${new Date().toLocaleDateString()}`,
      '----------------------------------------',
      `Completed Labs : ${stats.completedCount} / ${stats.totalCatalog}`,
      `Average Score  : ${stats.averageScore}%`,
      `Observations   : ${stats.totalObservations} logged`,
      '----------------------------------------',
      '',
    ];

    for (const item of items) {
      const rec = records[item.labId];
      lines.push(`• ${item.title} [${item.category}]`);
      lines.push(`  Status: ${item.status.toUpperCase()} (${item.progress}%)${item.score !== undefined ? ` | Quiz Score: ${item.score}%` : ''}`);
      if (rec && rec.observations.length > 0) {
        lines.push('  Logged Observations:');
        for (const obs of rec.observations.slice(0, 4)) {
          lines.push(`    - ${obs.summary} (${obs.timestamp})`);
        }
      }
      lines.push('');
    }
    return lines.join('\n');
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: `${profile.name} - PrayogKaksh Practical Record`,
        message: buildPlainReport(),
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.header, { borderBottomColor: theme.borderSubtle }]}>
            <View>
              <Text style={[styles.title, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                {isHindi ? 'प्रैक्टिकल रिकॉर्ड शीट' : 'Practical Record Report'}
              </Text>
              <Text style={[styles.subTitle, { color: theme.textMuted }]}>
                {isHindi ? `सत्यापन कोड: ${verificationId}` : `Verification ID: ${verificationId}`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Student Header Block */}
            <View style={[styles.metaCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
              <Text style={[styles.metaLine, { color: theme.text, fontWeight: '700' }]}>
                {profile.name} ({profile.rollNo})
              </Text>
              <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
                {schoolLicense.isActivated ? schoolLicense.schoolName : profile.college}
              </Text>
              <View style={styles.licenseBadgeRow}>
                <View
                  style={[
                    styles.licensePill,
                    { backgroundColor: schoolLicense.isActivated ? '#ECFDF5' : theme.primaryLight },
                  ]}>
                  <Ionicons
                    name={schoolLicense.isActivated ? 'shield-checkmark' : 'school-outline'}
                    size={13}
                    color={schoolLicense.isActivated ? '#059669' : theme.tint}
                  />
                  <Text
                    style={[
                      styles.licenseText,
                      { color: schoolLicense.isActivated ? '#059669' : theme.tint },
                    ]}>
                    {schoolLicense.isActivated
                      ? `${schoolLicense.plan} • ${schoolLicense.code}`
                      : schoolLicense.plan}
                  </Text>
                </View>
              </View>
            </View>

            {/* Summary KPIs */}
            <View style={styles.kpiRow}>
              <View style={[styles.kpiBox, { backgroundColor: isDark ? '#1E293B' : '#EEF2FF' }]}>
                <Text style={[styles.kpiVal, { color: theme.tint }]}>
                  {stats.completedCount}/{stats.totalCatalog}
                </Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  {isHindi ? 'पूर्ण लैब' : 'Completed'}
                </Text>
              </View>
              <View style={[styles.kpiBox, { backgroundColor: isDark ? '#064E3B' : '#ECFDF5' }]}>
                <Text style={[styles.kpiVal, { color: BrandColors.emerald }]}>{stats.averageScore}%</Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  {isHindi ? 'औसत अंक' : 'Avg Score'}
                </Text>
              </View>
              <View style={[styles.kpiBox, { backgroundColor: isDark ? '#3B0764' : '#FAF5FF' }]}>
                <Text style={[styles.kpiVal, { color: BrandColors.purple }]}>{stats.totalObservations}</Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  {isHindi ? 'प्रेक्षण' : 'Readings'}
                </Text>
              </View>
            </View>

            {/* Per-Lab Practical Entries */}
            {items.map((item) => {
              const rec = records[item.labId];
              return (
                <View key={item.labId} style={[styles.entryCard, { borderColor: theme.border }]}>
                  <View style={styles.entryTop}>
                    <Text style={[styles.entryTitle, { color: theme.text }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.entryStatus,
                        { color: item.status === 'completed' ? BrandColors.emerald : theme.tint },
                      ]}>
                      {item.status === 'completed' ? 'DONE' : `${item.progress}%`}
                    </Text>
                  </View>
                  <Text style={[styles.entryMeta, { color: theme.textMuted }]}>
                    {item.category}
                    {item.score !== undefined ? ` • Quiz: ${item.score}%` : ''}
                    {rec && rec.observations.length > 0 ? ` • ${rec.observations.length} logged` : ''}
                  </Text>
                  {rec && rec.observations.length > 0 && (
                    <View style={[styles.obsBox, { backgroundColor: theme.cardAlt }]}>
                      {rec.observations.slice(0, 3).map((obs) => (
                        <Text key={obs.id} style={[styles.obsLine, { color: theme.textSecondary }]}>
                          • {obs.summary}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.borderSubtle }]}>
            <TouchableOpacity style={[styles.shareBtn, { backgroundColor: theme.primary }]} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color={BrandColors.white} />
              <Text style={[styles.shareBtnText, { fontFamily: getFontFamily('bold', isHindi) }]}>
                {isHindi ? 'प्रैक्टिकल रिपोर्ट साझा / निर्यात करें' : 'Share / Export Practical Record'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18 },
  subTitle: { fontSize: 11.5, marginTop: 2 },
  closeBtn: { padding: 4 },
  body: { padding: 16, gap: 12 },
  metaCard: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  metaLine: { fontSize: 13 },
  licenseBadgeRow: { flexDirection: 'row', marginTop: 6 },
  licensePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  licenseText: { fontSize: 11.5, fontWeight: '700' },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiBox: { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center' },
  kpiVal: { fontSize: 17, fontWeight: '800' },
  kpiLbl: { fontSize: 11, marginTop: 2 },
  entryCard: { borderWidth: 1, borderRadius: 12, padding: 11, gap: 4 },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  entryTitle: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  entryStatus: { fontSize: 11, fontWeight: '800' },
  entryMeta: { fontSize: 11.5 },
  obsBox: { borderRadius: 8, padding: 8, marginTop: 4, gap: 3 },
  obsLine: { fontSize: 11, fontFamily: 'SpaceMono' },
  footer: { padding: 16, borderTopWidth: 1 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  shareBtnText: { color: BrandColors.white, fontSize: 14 },
});
