import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Tab = 'Beranda' | 'Kuis' | 'Peringkat' | 'Profil';

const COLORS = {
  blue: '#1D4ED8',
  navy: '#00257D',
  gold: '#FFE066',
  goldDeep: '#FEBF19',
  page: '#EEF3FF',
  card: '#FFFFFF',
  text: '#14264C',
  muted: '#8491AA',
  paleBlue: '#F0F4FF',
};

const badges = [
  { emoji: '🥇', name: 'Peraih medali' },
  { emoji: '🔥', name: 'Rajin bermain' },
  { emoji: '⭐', name: 'Bintang kelas' },
  { emoji: '🧠', name: 'Pemikir hebat' },
  { emoji: '🚀', name: 'Melaju cepat' },
  { emoji: '🎯', name: 'Tepat sasaran' },
  { emoji: '💡', name: 'Penuh ide' },
  { emoji: '🏆', name: 'Juara Dolan' },
];

const answers = [
  { label: 'A', text: 'HyperText Markup Language', color: '#A9B9FF' },
  { label: 'B', text: 'HighText Machine Language', color: '#FFC27A' },
  { label: 'C', text: 'Home Tool Markup Language', color: '#59E1CC' },
  { label: 'D', text: 'Hyper Transfer Main Link', color: '#F39ACB' },
];

const rankings = [
  { place: '1', name: 'Tina Kurnia', points: '860', medal: '🥇' },
  { place: '2', name: 'Rara', points: '820', medal: '🥈' },
  { place: '3', name: 'Dimas', points: '790', medal: '🥉' },
  { place: '4', name: 'Salsa', points: '760', medal: '⭐' },
  { place: '5', name: 'Fajar', points: '700', medal: '⭐' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Beranda');
  const [profileName, setProfileName] = useState('Sobat Dolan');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(2450);

  useEffect(() => {
    void (async () => {
      try {
        const [savedName, savedPhoto] = await Promise.all([
          AsyncStorage.getItem('dolan-mobile-name'),
          AsyncStorage.getItem('dolan-mobile-photo'),
        ]);
        if (savedName) setProfileName(savedName);
        if (savedPhoto) setProfilePhoto(savedPhoto);
      } catch {
        // The profile still works for this session if device storage is unavailable.
      }
    })();
  }, []);

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Izin diperlukan', 'Izinkan akses foto agar kamu bisa memilih foto profil.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const uri = asset.base64
      ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;
    setProfilePhoto(uri);
    try {
      await AsyncStorage.setItem('dolan-mobile-photo', uri);
    } catch {
      Alert.alert('Foto dipilih', 'Foto tampil di profil, tetapi belum bisa disimpan di perangkat.');
    }
  };

  const saveName = async (value: string) => {
    const name = value.trim() || 'Sobat Dolan';
    setProfileName(name);
    try {
      await AsyncStorage.setItem('dolan-mobile-name', name);
    } catch {
      // Keep the name in memory when persistent storage is unavailable.
    }
  };

  const answerQuestion = () => {
    if (selectedAnswer === null) {
      Alert.alert('Pilih jawaban', 'Pilih salah satu jawaban terlebih dahulu.');
      return;
    }
    if (selectedAnswer === 0) setScore((current) => current + 100);
    Alert.alert(selectedAnswer === 0 ? 'Benar! 🎉' : 'Tetap semangat!', selectedAnswer === 0 ? '+100 poin untukmu.' : 'Coba lagi di pertanyaan berikutnya.');
    setSelectedAnswer(null);
  };

  const openRoom = () => {
    if (!roomCode.trim()) {
      Alert.alert('Kode belum diisi', 'Masukkan kode permainan dari gurumu.');
      return;
    }
    setTab('Kuis');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.app}>
        <View style={styles.header}>
          <View style={styles.brandGroup}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View>
            <View><Text style={styles.brandName}>DOLAN PTI</Text><Text style={styles.brandTagline}>Belajar jadi seru</Text></View>
          </View>
          <View style={styles.headerStats}>
            <View style={styles.headerPill}><Text style={styles.headerPillText}>🔥 5</Text></View>
            <View style={styles.headerPill}><Text style={styles.headerPillText}>⭐ {score.toLocaleString('id-ID')}</Text></View>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {tab === 'Beranda' && (
            <View>
              <Text style={styles.eyebrow}>🌈 DUNIA BELAJAR DOLAN</Text>
              <Text style={styles.pageTitle}>Halo, {profileName}! 👋</Text>
              <Text style={styles.pageSubtitle}>Siap bermain sambil belajar hari ini?</Text>

              <View style={styles.featureCard}>
                <View style={styles.featureTopline}><Text style={styles.featureTag}>KUIS PILIHAN</Text><Text style={styles.featureIcon}>🎮</Text></View>
                <Text style={styles.featureTitle}>Speed Clash</Text>
                <Text style={styles.featureDescription}>Bab 3 · Barisan dan deret · 10 soal · mode latihan</Text>
                <Pressable style={styles.goldButton} onPress={() => setTab('Kuis')}><Text style={styles.goldButtonText}>Mulai belajar  →</Text></Pressable>
              </View>

              <View style={styles.sectionHeadingRow}><Text style={styles.sectionTitle}>Gabung permainan</Text><Text style={styles.sectionLink}>Kode dari guru</Text></View>
              <View style={styles.joinCard}>
                <Text style={styles.bodyCopy}>Masukkan kode kelas atau permainanmu.</Text>
                <View style={styles.joinRow}>
                  <TextInput value={roomCode} onChangeText={setRoomCode} placeholder="Contoh: DOLAN26" placeholderTextColor="#929DB4" autoCapitalize="characters" style={styles.roomInput} />
                  <Pressable style={styles.joinButton} onPress={openRoom}><Text style={styles.joinButtonText}>→</Text></Pressable>
                </View>
              </View>

              <View style={styles.sectionHeadingRow}><Text style={styles.sectionTitle}>Progres belajarku</Text><Pressable onPress={() => setTab('Profil')}><Text style={styles.sectionLink}>Lihat profil</Text></Pressable></View>
              <View style={styles.progressGrid}>
                <View style={styles.progressCard}><Text style={styles.progressIcon}>⭐</Text><Text style={styles.progressValue}>{score.toLocaleString('id-ID')}</Text><Text style={styles.progressLabel}>Total poin</Text></View>
                <View style={styles.progressCard}><Text style={styles.progressIcon}>🏆</Text><Text style={styles.progressValue}>7</Text><Text style={styles.progressLabel}>Lencana</Text></View>
                <View style={styles.progressCard}><Text style={styles.progressIcon}>🎮</Text><Text style={styles.progressValue}>12</Text><Text style={styles.progressLabel}>Permainan</Text></View>
              </View>
            </View>
          )}

          {tab === 'Kuis' && (
            <View>
              <Text style={styles.eyebrow}>🎯 SPEED CLASH · BAB 3</Text>
              <View style={styles.quizMeta}><Text style={styles.quizMetaText}>SOAL 3 / 10</Text><Text style={styles.quizMetaText}>⭐ {score.toLocaleString('id-ID')}</Text></View>
              <View style={styles.questionCard}><Text style={styles.questionText}>Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?</Text></View>
              <Text style={styles.answerHint}>Pilih jawaban yang menurutmu benar</Text>
              <View style={styles.answerGrid}>{answers.map((answer, index) => <Pressable key={answer.label} onPress={() => setSelectedAnswer(index)} style={[styles.answerCard, { backgroundColor: answer.color }, selectedAnswer === index && styles.answerSelected]}><Text style={styles.answerLabel}>{answer.label}</Text><Text style={styles.answerText}>{['100', '110', '120', '90'][index]}</Text></Pressable>)}</View>
              <Pressable style={styles.goldButton} onPress={answerQuestion}><Text style={styles.goldButtonText}>Kirim jawaban  →</Text></Pressable>
              <Text style={styles.quizFootnote}>Jawab cepat untuk mendapatkan poin tambahan!</Text>
            </View>
          )}

          {tab === 'Peringkat' && (
            <View>
              <Text style={styles.eyebrow}>🏆 PAPAN PERINGKAT</Text>
              <Text style={styles.pageTitle}>Hebat, teruskan! ✨</Text>
              <Text style={styles.pageSubtitle}>Kumpulkan poin dan naik ke posisi teratas.</Text>
              <View style={styles.rankHero}><Text style={styles.rankHeroEmoji}>🥇</Text><View><Text style={styles.rankHeroTitle}>Peringkat kelas</Text><Text style={styles.rankHeroSubtitle}>Kamu punya {score.toLocaleString('id-ID')} poin</Text></View><Text style={styles.rankHeroPlace}>#4</Text></View>
              <View style={styles.rankListCard}>{rankings.map((item) => <View key={item.place} style={styles.rankRow}><Text style={styles.rankPlace}>{item.place}</Text><Text style={styles.rankMedal}>{item.medal}</Text><Text style={styles.rankName}>{item.name}</Text><Text style={styles.rankPoints}>{item.points} ⭐</Text></View>)}</View>
            </View>
          )}

          {tab === 'Profil' && (
            <View>
              <Text style={styles.eyebrow}>🙂 AKUN PEMAIN</Text>
              <Text style={styles.pageTitle}>Profil</Text>
              <View style={styles.profileCard}>
                <View style={styles.avatarRing}>
                  {profilePhoto ? <Image source={{ uri: profilePhoto }} style={styles.avatarImage} /> : <Text style={styles.avatarEmoji}>🦉</Text>}
                  <Pressable style={styles.avatarCamera} onPress={choosePhoto}><Text style={styles.cameraEmoji}>📷</Text></Pressable>
                </View>
                <Text style={styles.profileName}>{profileName}</Text>
                <Text style={styles.profileLevel}>Level 7 · {score.toLocaleString('id-ID')} XP</Text>
                <View style={styles.levelTrack}><View style={styles.levelFill} /></View>
                <Text style={styles.badgesTitle}>Lencana</Text>
                <View style={styles.badgesGrid}>{badges.map((badge) => <View key={badge.name} style={styles.badgeTile}><Text style={styles.badgeEmoji}>{badge.emoji}</Text></View>)}</View>
                <Pressable style={styles.changePhotoButton} onPress={choosePhoto}><Text style={styles.changePhotoText}>{profilePhoto ? 'Ganti foto profil' : 'Unggah foto profil'}</Text></Pressable>
                {profilePhoto && <Pressable onPress={async () => { setProfilePhoto(null); await AsyncStorage.removeItem('dolan-mobile-photo'); }}><Text style={styles.removePhotoText}>Hapus foto</Text></Pressable>}
                <TextInput value={profileName} onChangeText={(value) => { setProfileName(value); void AsyncStorage.setItem('dolan-mobile-name', value); }} onEndEditing={(event) => { void saveName(event.nativeEvent.text); }} style={styles.nameInput} placeholder="Nama panggilan" placeholderTextColor={COLORS.muted} />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomNav}>
          {([
            { name: 'Beranda' as const, icon: '🏠' },
            { name: 'Kuis' as const, icon: '🎮' },
            { name: 'Peringkat' as const, icon: '🏆' },
            { name: 'Profil' as const, icon: '🙂' },
          ]).map((item) => (
            <Pressable key={item.name} onPress={() => setTab(item.name)} style={[styles.navItem, tab === item.name && styles.navItemActive]}>
              <Text style={styles.navIcon}>{item.icon}</Text><Text style={[styles.navLabel, tab === item.name && styles.navLabelActive]}>{item.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.navy },
  app: { flex: 1, backgroundColor: COLORS.page },
  header: { minHeight: 62, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.navy },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.gold, elevation: 3 },
  brandMarkText: { color: COLORS.navy, fontSize: 22, fontWeight: '900' },
  brandName: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 0.3 },
  brandTagline: { color: '#D9E5FF', fontSize: 9, marginTop: 1 },
  headerStats: { flexDirection: 'row', gap: 6 },
  headerPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 15, backgroundColor: '#17439F' },
  headerPillText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  scroll: { flex: 1 },
  scrollContent: { padding: 17, paddingBottom: 22 },
  eyebrow: { color: COLORS.blue, fontWeight: '900', letterSpacing: 1, fontSize: 10, marginTop: 3, marginBottom: 7 },
  pageTitle: { color: COLORS.text, fontSize: 24, lineHeight: 30, fontWeight: '900' },
  pageSubtitle: { marginTop: 4, marginBottom: 17, color: COLORS.muted, fontSize: 13 },
  featureCard: { padding: 16, borderRadius: 19, backgroundColor: COLORS.blue, marginTop: 7, marginBottom: 19, elevation: 4 },
  featureTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  featureTag: { color: COLORS.gold, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  featureIcon: { fontSize: 23 },
  featureTitle: { marginTop: 8, color: '#fff', fontSize: 19, fontWeight: '900' },
  featureDescription: { marginTop: 3, color: '#DCE8FF', fontSize: 10 },
  goldButton: { minHeight: 43, marginTop: 15, borderRadius: 12, backgroundColor: COLORS.gold, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  goldButtonText: { color: COLORS.navy, fontSize: 13, fontWeight: '900' },
  sectionHeadingRow: { marginBottom: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: COLORS.text, fontSize: 15, fontWeight: '900' },
  sectionLink: { color: COLORS.blue, fontSize: 10, fontWeight: '800' },
  joinCard: { padding: 14, marginBottom: 18, borderRadius: 16, borderWidth: 1, borderColor: '#E0E8FC', backgroundColor: COLORS.card },
  bodyCopy: { color: COLORS.muted, fontSize: 11, marginBottom: 9 },
  joinRow: { flexDirection: 'row', gap: 8 },
  roomInput: { flex: 1, height: 42, paddingHorizontal: 12, borderRadius: 11, backgroundColor: COLORS.paleBlue, color: COLORS.text, fontSize: 12 },
  joinButton: { width: 44, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: COLORS.blue },
  joinButtonText: { color: '#fff', fontSize: 23, fontWeight: '800' },
  progressGrid: { flexDirection: 'row', gap: 9 },
  progressCard: { flex: 1, alignItems: 'center', paddingVertical: 13, borderRadius: 15, backgroundColor: COLORS.card, borderWidth: 1, borderColor: '#E0E8FC' },
  progressIcon: { fontSize: 19 },
  progressValue: { marginTop: 4, color: COLORS.text, fontWeight: '900', fontSize: 17 },
  progressLabel: { marginTop: 1, color: COLORS.muted, fontSize: 9 },
  quizMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 10 },
  quizMetaText: { color: COLORS.navy, fontSize: 11, fontWeight: '900' },
  questionCard: { minHeight: 160, padding: 21, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: '#111338' },
  questionText: { color: '#fff', fontSize: 19, lineHeight: 27, fontWeight: '800', textAlign: 'center' },
  answerHint: { marginTop: 15, marginBottom: 9, color: COLORS.muted, fontSize: 11, textAlign: 'center' },
  answerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 9 },
  answerCard: { width: '48%', minHeight: 68, padding: 10, justifyContent: 'center', borderRadius: 13, borderWidth: 2, borderColor: 'transparent' },
  answerSelected: { borderColor: COLORS.navy, transform: [{ scale: 0.98 }] },
  answerLabel: { color: '#25345C', fontSize: 9, fontWeight: '900' },
  answerText: { marginTop: 3, color: '#111338', fontSize: 13, fontWeight: '900' },
  quizFootnote: { marginTop: 12, color: COLORS.muted, fontSize: 10, textAlign: 'center' },
  rankHero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 12, padding: 15, borderRadius: 17, backgroundColor: COLORS.blue },
  rankHeroEmoji: { fontSize: 27 },
  rankHeroTitle: { color: '#fff', fontWeight: '900', fontSize: 13 },
  rankHeroSubtitle: { marginTop: 3, color: '#DBE7FF', fontSize: 10 },
  rankHeroPlace: { marginLeft: 'auto', color: COLORS.gold, fontSize: 21, fontWeight: '900' },
  rankListCard: { paddingHorizontal: 13, paddingVertical: 5, borderRadius: 17, backgroundColor: COLORS.card },
  rankRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#EDF1FA' },
  rankPlace: { width: 15, color: COLORS.muted, fontSize: 11, fontWeight: '800' },
  rankMedal: { fontSize: 18 },
  rankName: { flex: 1, color: COLORS.text, fontSize: 12, fontWeight: '800' },
  rankPoints: { color: COLORS.blue, fontSize: 11, fontWeight: '900' },
  profileCard: { marginTop: 4, alignItems: 'center', padding: 19, borderRadius: 22, backgroundColor: COLORS.card, elevation: 4, shadowColor: '#304A88', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  avatarRing: { width: 82, height: 82, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: COLORS.goldDeep, borderRadius: 44, backgroundColor: '#FFF8E0' },
  avatarImage: { width: 74, height: 74, borderRadius: 38 },
  avatarEmoji: { fontSize: 42 },
  avatarCamera: { position: 'absolute', right: -3, bottom: -2, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', borderRadius: 15, backgroundColor: COLORS.navy },
  cameraEmoji: { fontSize: 12 },
  profileName: { marginTop: 9, color: COLORS.text, fontSize: 17, fontWeight: '900' },
  profileLevel: { marginTop: 3, color: COLORS.muted, fontSize: 12 },
  levelTrack: { width: '80%', height: 6, marginTop: 11, overflow: 'hidden', borderRadius: 6, backgroundColor: '#E7EDFC' },
  levelFill: { width: '64%', height: '100%', borderRadius: 6, backgroundColor: COLORS.goldDeep },
  badgesTitle: { marginTop: 15, marginBottom: 9, color: COLORS.text, fontSize: 14, fontWeight: '900' },
  badgesGrid: { width: 200, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  badgeTile: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: COLORS.paleBlue },
  badgeEmoji: { fontSize: 21 },
  changePhotoButton: { marginTop: 13, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 11, backgroundColor: COLORS.blue },
  changePhotoText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  removePhotoText: { marginTop: 7, color: '#A84356', fontSize: 10, fontWeight: '800' },
  nameInput: { width: '85%', height: 39, marginTop: 12, paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.paleBlue, color: COLORS.text, textAlign: 'center', fontSize: 11 },
  bottomNav: { flexDirection: 'row', gap: 4, marginHorizontal: 9, marginBottom: 7, padding: 5, borderRadius: 19, backgroundColor: '#fff', elevation: 8, shadowColor: '#173D72', shadowOpacity: 0.14, shadowRadius: 13, shadowOffset: { width: 0, height: 4 } },
  navItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 13 },
  navItemActive: { backgroundColor: COLORS.blue, borderBottomWidth: 3, borderBottomColor: COLORS.goldDeep },
  navIcon: { fontSize: 16 },
  navLabel: { color: COLORS.navy, fontSize: 9, fontWeight: '800' },
  navLabelActive: { color: '#fff' },
});
