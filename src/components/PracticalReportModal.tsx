import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [activeView, setActiveView] = useState<'record' | 'certificate'>('record');

  const profile = getDisplayProfile(user, language);
  const progressList = getMergedProgressList(language);
  const stats = getStats(language);
  const campusName = schoolLicense.isActivated ? schoolLicense.schoolName : profile.college;
  const verificationHash = `PK-${(profile.rollNo || '2026').replace(/[^A-Z0-9]/gi, '').slice(0, 6)}-${stats.completedCount}${stats.totalObservations}`;
  const todayStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const buildPlainTextReport = () => {
    if (activeView === 'certificate') {
      return [
        '================================================',
        isHindi ? 'प्रयोगकक्ष (PrayogKaksh) — पूर्णता प्रमाण-पत्र' : 'PRAYOGKAKSH — CERTIFICATE OF COMPLETION',
        '================================================',
        isHindi ? 'यह प्रमाणित किया जाता है कि:' : 'This is to certify that:',
        `  ${profile.name} (${profile.rollNo})`,
        `  ${campusName}`,
        '',
        isHindi
          ? `ने प्रयोगकक्ष वर्चुअल विज्ञान प्रयोगशाला में ${stats.completedCount} प्रयोग सफलतापूर्वक पूर्ण किए हैं`
          : `has successfully completed ${stats.completedCount} virtual science laboratory experiments`,
        isHindi
          ? `तथा ${stats.averageScore}% औसत प्राप्तांक एवं ${stats.totalObservations} दर्ज प्रेक्षणों के साथ उत्कृष्ट प्रदर्शन किया है।`
          : `with an average assessment score of ${stats.averageScore}% and ${stats.totalObservations} logged observations.`,
        '',
        `Date: ${todayStr}`,
        `Verification ID: ${verificationHash}`,
        `License Tier: ${schoolLicense.isActivated ? `${schoolLicense.plan} (${schoolLicense.code})` : 'Starter Free'}`,
        '================================================',
      ].join('\n');
    }

    const lines: string[] = [
      '========================================',
      isHindi ? 'प्रयोगकक्ष (PrayogKaksh) — प्रायोगिक अभिलेख पत्र' : 'PRAYOGKAKSH — OFFICIAL PRACTICAL RECORD',
      '========================================',
      `Student: ${profile.name}`,
      `Roll No: ${profile.rollNo}`,
      `School : ${campusName}`,
      `License: ${schoolLicense.isActivated ? `${schoolLicense.plan} (${schoolLicense.code})` : 'Starter Free'}`,
      `Summary: ${stats.completedCount}/${stats.totalCatalog} Labs Completed | Avg Score: ${stats.averageScore}% | Observations: ${stats.totalObservations}`,
      `Verify ID: ${verificationHash}`,
      '----------------------------------------',
    ];

    for (const item of progressList) {
      const rec = records[item.labId];
      lines.push(`\n[${item.status.toUpperCase()}] ${item.title} (${item.category})`);
      lines.push(`  Progress: ${item.progress}% | Score: ${item.score !== undefined ? `${item.score}%` : 'N/A'}`);
      if (rec && rec.observations.length > 0) {
        lines.push('  Logged Observations:');
        rec.observations.slice(0, 5).forEach((obs, i) => {
          lines.push(`    ${i + 1}. ${obs.summary} (${obs.timestamp})`);
        });
      }
    }

    lines.push('\nGenerated offline by PrayogKaksh Virtual Science Labs.');
    return lines.join('\n');
  };

  const handleShareReport = async () => {
    try {
      await Share.share({
        title:
          activeView === 'certificate'
            ? (isHindi ? 'प्रयोगकक्ष प्रमाण-पत्र' : 'PrayogKaksh Completion Certificate')
            : (isHindi ? 'प्रयोगकक्ष प्रैक्टिकल रिपोर्ट' : 'PrayogKaksh Practical Record'),
        message: buildPlainTextReport(),
      });
    } catch {
      Alert.alert(
        isHindi ? 'रिपोर्ट तैयार' : 'Export Ready',
        isHindi ? 'आपका अभिलेख/प्रमाण-पत्र साझा करने के लिए तैयार है।' : 'Your practical record / certificate is ready to share.'
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
              {isHindi ? 'प्रैक्टिकल रिकॉर्ड एवं प्रमाण-पत्र' : 'Practical Record & Certificate'}
            </Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              {isHindi ? 'स्कूल आकलन व पूर्णता प्रमाण-पत्र' : 'School Assessment & Completion Credential'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.cardAlt }]}>
            <Ionicons name="close" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Segmented Switch: Practical Record vs Certificate */}
        <View style={[styles.switchBar, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.switchBtn, activeView === 'record' && { backgroundColor: theme.card }]}
            onPress={() => setActiveView('record')}>
            <Ionicons name="document-text-outline" size={16} color={activeView === 'record' ? theme.tint : theme.textMuted} />
            <Text style={[styles.switchText, { color: activeView === 'record' ? theme.tint : theme.textMuted }]}>
              {isHindi ? 'प्रैक्टिकल रिकॉर्ड' : 'Practical Record'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.switchBtn, activeView === 'certificate' && { backgroundColor: theme.card }]}
            onPress={() => setActiveView('certificate')}>
            <Ionicons name="ribbon-outline" size={16} color={activeView === 'certificate' ? theme.tint : theme.textMuted} />
            <Text style={[styles.switchText, { color: activeView === 'certificate' ? theme.tint : theme.textMuted }]}>
              {isHindi ? 'प्रमाण-पत्र' : 'Certificate'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {activeView === 'certificate' ? (
            <View
              style={[
                styles.certificateFrame,
                {
                  backgroundColor: theme.card,
                  borderColor: BrandColors.amber,
                },
              ]}>
              <View style={[styles.certSeal, { backgroundColor: isDark ? '#78350F' : '#FEF3C7' }]}>
                <Ionicons name="ribbon" size={38} color={BrandColors.amber} />
              </View>
              <Text style={[styles.certOrg, { color: theme.tint }]}>
                PRAYOGKAKSH • प्रयोगकक्ष
              </Text>
              <Text style={[styles.certHeading, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                {isHindi ? 'प्रयोगशाला पूर्णता प्रमाण-पत्र' : 'Certificate of Lab Completion'}
              </Text>
              <Text style={[styles.certSubText, { color: theme.textSecondary }]}>
                {isHindi ? 'यह प्रमाणित किया जाता है कि' : 'This certifies that'}
              </Text>
              <Text style={[styles.certRecipient, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                {profile.name}
              </Text>
              <Text style={[styles.certCampus, { color: theme.textMuted }]}>
                {campusName} • {profile.rollNo}
              </Text>
              <Text style={[styles.certBody, { color: theme.textSecondary, fontFamily: getFontFamily('regular', isHindi) }]}>
                {isHindi
                  ? `ने विद्यालयी विज्ञान पाठ्यक्रम के ${stats.completedCount} प्रयोग सफलतापूर्वक पूर्ण किए हैं (${stats.averageScore}% औसत अंक, ${stats.totalObservations} प्रेक्षण)।`
                  : `has successfully completed ${stats.completedCount} STEM virtual laboratory practicals with an average score of ${stats.averageScore}% and ${stats.totalObservations} recorded observations.`}
              </Text>

              <View style={[styles.certFooterRow, { borderTopColor: theme.borderSubtle }]}>
                <View>
                  <Text style={[styles.certMetaLabel, { color: theme.textMuted }]}>{isHindi ? 'दिनांक' : 'Issued On'}</Text>
                  <Text style={[styles.certMetaVal, { color: theme.text }]}>{todayStr}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.certMetaLabel, { color: theme.textMuted }]}>{isHindi ? 'सत्यापन आईडी' : 'Verify ID'}</Text>
                  <Text style={[styles.certMetaVal, { color: theme.tint }]}>{verificationHash}</Text>
                </View>
              </View>
            </View>
          ) : (
            <>
              {/* Student & School Header Card */}
              <View style={[styles.sheetCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.planPill,
                      {
                        backgroundColor: schoolLicense.isActivated
                          ? (isDark ? '#064E3B' : '#ECFDF5')
                          : theme.primaryLight,
                      },
                    ]}>
                    <Ionicons
                      name={schoolLicense.isActivated ? 'shield-checkmark' : 'school-outline'}
                      size={14}
                      color={schoolLicense.isActivated ? BrandColors.emerald : theme.tint}
                    />
                    <Text
                      style={[
                        styles.planPillText,
                        { color: schoolLicense.isActivated ? BrandColors.emerald : theme.tint },
                      ]}>
                      {schoolLicense.isActivated
                        ? `${schoolLicense.plan} • ${schoolLicense.code}`
                        : isHindi ? 'फ्री छात्र संस्करण' : 'Starter Free Edition'}
                    </Text>
                  </View>
                  <Text style={[styles.verifyCode, { color: theme.textMuted }]}>{verificationHash}</Text>
                </View>

                <Text style={[styles.studentName, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                  {profile.name}
                </Text>
                <Text style={[styles.metaLine, { color: theme.textSecondary }]}>
                  {campusName} • {profile.rollNo}
                </Text>

                <View style={[styles.statsRow, { borderTopColor: theme.borderSubtle }]}>
                  <View style={styles.statCol}>
                    <Text style={[styles.statVal, { color: theme.tint }]}>{stats.completedCount}</Text>
                    <Text style={[styles.statLabel, { color: theme.textMuted }]}>{isHindi ? 'पूर्ण लैब' : 'Completed'}</Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={[styles.statVal, { color: BrandColors.emerald }]}>{stats.averageScore}%</Text>
                    <Text style={[styles.statLabel, { color: theme.textMuted }]}>{isHindi ? 'औसत अंक' : 'Avg Score'}</Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={[styles.statVal, { color: BrandColors.purple }]}>{stats.totalObservations}</Text>
                    <Text style={[styles.statLabel, { color: theme.textMuted }]}>{isHindi ? 'प्रेक्षण' : 'Readings'}</Text>
                  </View>
                </View>
              </View>

              {/* Experiment Entries */}
              {progressList.map((item) => {
                const rec = records[item.labId];
                return (
                  <View key={item.labId} style={[styles.entryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.entryTop}>
                      <Text style={[styles.entryTitle, { color: theme.text, fontFamily: getFontFamily('bold', isHindi) }]}>
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.entryStatus,
                          { color: item.status === 'completed' ? BrandColors.emerald : theme.tint },
                        ]}>
                        {item.status === 'completed'
                          ? (isHindi ? 'पूर्ण' : 'COMPLETED')
                          : `${item.progress}%`}
                      </Text>
                    </View>
                    <Text style={[styles.entryMeta, { color: theme.textMuted }]}>
                      {item.category} • {isHindi ? 'अंक' : 'Score'}: {item.score !== undefined ? `${item.score}%` : '—'} • {item.lastAccessed}
                    </Text>

                    {rec && rec.observations.length > 0 && (
                      <View style={[styles.obsBox, { backgroundColor: theme.cardAlt }]}>
                        <Text style={[styles.obsHeader, { color: theme.textSecondary }]}>
                          {isHindi ? 'दर्ज किए गए प्रेक्षण:' : 'Recorded Observations:'}
                        </Text>
                        {rec.observations.slice(0, 4).map((obs) => (
                          <Text key={obs.id} style={[styles.obsLine, { color: theme.text }]}>
                            • {obs.summary} ({obs.timestamp})
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </>
          )}
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: theme.border, backgroundColor: theme.background }]}>
          <TouchableOpacity style={[styles.shareBtn, { backgroundColor: theme.primary }]} onPress={handleShareReport}>
            <Ionicons name="share-outline" size={18} color={BrandColors.white} />
            <Text style={[styles.shareBtnText, { fontFamily: getFontFamily('bold', isHindi) }]}>
              {activeView === 'certificate'
                ? (isHindi ? 'प्रमाण-पत्र साझा / डाउनलोड करें' : 'Share & Export Certificate')
                : (isHindi ? 'प्रैक्टिकल रिपोर्ट साझा / निर्यात करें' : 'Export & Share Practical Record')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18 },
  headerSub: { fontSize: 12, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  switchBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  switchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  switchText: { fontSize: 12.5, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  certificateFrame: {
    borderRadius: 16,
    borderWidth: 2,
    padding: 20,
    alignItems: 'center',
  },
  certSeal: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  certOrg: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 4 },
  certHeading: { fontSize: 20, textAlign: 'center', marginBottom: 12 },
  certSubText: { fontSize: 12.5, marginBottom: 4 },
  certRecipient: { fontSize: 21, textAlign: 'center', marginBottom: 2 },
  certCampus: { fontSize: 12.5, textAlign: 'center', marginBottom: 14 },
  certBody: { fontSize: 13.5, lineHeight: 20, textAlign: 'center', marginBottom: 18 },
  certFooterRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  certMetaLabel: { fontSize: 10.5, marginBottom: 2 },
  certMetaVal: { fontSize: 12.5, fontWeight: '700' },
  sheetCard: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 14 },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  planPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 },
  planPillText: { fontSize: 11, fontWeight: '700' },
  verifyCode: { fontSize: 11, fontWeight: '700' },
  studentName: { fontSize: 17, marginBottom: 3 },
  metaLine: { fontSize: 12.5, marginBottom: 12 },
  statsRow: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 10 },
  statCol: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 17, fontWeight: '800' },
  statLabel: { fontSize: 11, marginTop: 2 },
  entryCard: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 10 },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  entryTitle: { flex: 1, fontSize: 14 },
  entryStatus: { fontSize: 11, fontWeight: '800' },
  entryMeta: { fontSize: 11.5, marginTop: 4 },
  obsBox: { marginTop: 8, padding: 8, borderRadius: 8 },
  obsHeader: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  obsLine: { fontSize: 11.5, lineHeight: 17 },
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
