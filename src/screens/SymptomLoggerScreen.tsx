import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  ScrollView,
  Pressable,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { Ionicons } from '@expo/vector-icons';

const symptoms = [
  'acne',
  'anxiety',
  'bloating',
  'cravings',
  'fatigue',
  'low mood',
  'stress',
];

const severityLabels = {
  1: 'Very mild',
  2: 'Mild',
  3: 'Moderate',
  4: 'Severe',
  5: 'Very severe',
};

export default function SymptomLoggerScreen({ navigation }) {
  const [symptom, setSymptom] = useState('stress');
  const [severity, setSeverity] = useState(3);
  const [modalVisible, setModalVisible] = useState(false);
  const [nudgeText, setNudgeText] = useState('');
  const [nudgeId, setNudgeId] = useState(null);
  const [logId, setLogId] = useState(null);
  const [infoVisible, setInfoVisible] = useState(false);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id || null);
    };
    fetchUser();
  }, []);

  const handleSave = async () => {
    if (!userId) {
      Alert.alert('User not authenticated.');
      return;
    }

    const { data: log, error: logErr } = await supabase
      .from('symptom_logs')
      .insert({ user_id: userId, symptom, severity })
      .select('id, created_at')
      .single();

    if (logErr) {
      Alert.alert('Error saving', logErr.message);
      return;
    }

    setLogId(log.id);

    const { data: jitTemplates } = await supabase
      .from('nudge_templates')
      .select('*')
      .eq('category', 'symptom_jit')
      .eq('key', symptom)
      .eq('severity', severity);

    const jit = jitTemplates?.[0];
    if (jit) {
      setNudgeText(jit.text);
      setNudgeId(jit.id);
      setModalVisible(true);

      await supabase
        .from('symptom_logs')
        .update({
          jit_sent: true,
          nudge_template_id: jit.id,
        })
        .eq('id', log.id);
    }

    const schedTimes = {
      stress: '17:00',
      'low mood': '20:00',
      cravings: '16:30',
      fatigue: '21:00',
      bloating: '09:00',
      anxiety: '18:00',
      acne: '10:30',
    };

    const computeSendAt = (createdAt, hhmm) => {
      const [h, m] = hhmm.split(':').map(Number);
      const base = new Date(createdAt);
      base.setHours(h, m, 0, 0);
      if (new Date() > base) base.setDate(base.getDate() + 1);
      return base.toISOString();
    };

    const { data: schedTemplates } = await supabase
      .from('nudge_templates')
      .select('*')
      .eq('category', 'symptom_sched')
      .eq('key', symptom);

    const schedTemplate = schedTemplates?.[0];
    if (schedTemplate) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);

      const { data: todayQueue } = await supabase
        .from('nudge_queue')
        .select('*')
        .eq('user_id', userId)
        .gte('send_at', start.toISOString())
        .lt('send_at', end.toISOString());

      if ((todayQueue?.length || 0) < 4) {
        const send_at = computeSendAt(log.created_at, schedTimes[symptom]);
        await supabase.from('nudge_queue').insert({
          user_id: userId,
          template_id: schedTemplate.id,
          send_at,
        });
      }
    }

    if (!jit) {
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }
  };

  const submitFeedback = async (liked) => {
    if (!nudgeId || !logId) return;

    const { error } = await supabase
      .from('symptom_logs')
      .update({ nudge_liked: liked })
      .eq('id', logId);

    if (error) {
      Alert.alert('Error submitting feedback', error.message);
    } else {
      Alert.alert('Thanks for your feedback!');
    }

    setModalVisible(false);
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  const handleFeelingFine = async () => {
    if (!userId) return;
    await supabase
      .from('symptom_logs')
      .insert({ user_id: userId, symptom: 'none', severity: 0 });

    Alert.alert('Great!', 'Thanks for letting us know.');
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>What are you experiencing right now?</Text>
        <Pressable onPress={() => setInfoVisible(true)}>
          <Ionicons name="information-circle-outline" size={22} color="#555" />
        </Pressable>
      </View>

      <TouchableOpacity style={styles.fineBtn} onPress={handleFeelingFine}>
        <Text style={styles.fineText}>I’m feeling fine</Text>
      </TouchableOpacity>

      <View style={styles.symptomList}>
        {symptoms.map((s) => (
          <TouchableOpacity
            key={s}
            style={[
              styles.symptomButton,
              symptom === s && styles.symptomSelected,
            ]}
            onPress={() => setSymptom(s)}
          >
            <Text style={styles.symptomText}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Symptom Severity: {severity}</Text>
      <View style={styles.severityScale}>
        {[1, 2, 3, 4, 5].map((level) => (
          <TouchableOpacity
            key={level}
            onPress={() => setSeverity(level)}
            style={[
              styles.severityBtn,
              severity === level && styles.severitySelected,
            ]}
          >
            <Text style={styles.severityText}>{level}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.severityLabel}>{severityLabels[severity]}</Text>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveText}>Save</Text>
      </TouchableOpacity>

      {/* JIT Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalWrapper}>
          <View style={styles.modal}>
            <Text style={styles.nudgeText}>💡 {nudgeText}</Text>
            <View style={styles.feedbackRow}>
              <TouchableOpacity
                style={styles.acceptButton}
                onPress={() => submitFeedback(true)}
              >
                <Text style={styles.feedbackText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rejectButton}
                onPress={() => submitFeedback(false)}
              >
                <Text style={styles.feedbackText}>Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Info Modal */}
      <Modal visible={infoVisible} transparent animationType="fade">
        <View style={styles.modalWrapper}>
          <View style={styles.infoModal}>
            <Text style={styles.nudgeText}>
              Log any symptoms you’re experiencing right now. Choose one symptom at a time, then rate its severity. If you're not feeling any symptoms, just tap ‘I’m feeling fine.’
            </Text>
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={() => setInfoVisible(false)}
            >
              <Text style={styles.feedbackText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    backgroundColor: '#f5fbf5',
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
  },
  fineBtn: {
    backgroundColor: '#d0ece2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  fineText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1a4736',
  },
  symptomList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  symptomButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: '#E0F1E8',
    borderRadius: 8,
  },
  symptomSelected: {
    backgroundColor: '#A8D5BA',
  },
  symptomText: {
    fontSize: 16,
    color: '#333',
  },
  label: {
    fontSize: 16,
    marginBottom: 6,
  },
  severityScale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  severityBtn: {
    padding: 12,
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    width: 48,
    alignItems: 'center',
  },
  severitySelected: {
    backgroundColor: '#90cdf4',
  },
  severityText: {
    fontWeight: '600',
  },
  severityLabel: {
    fontSize: 14,
    color: '#555',
    marginBottom: 20,
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  saveText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalWrapper: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 20,
  },
  modal: {
    backgroundColor: '#f9f5d7',
    padding: 24,
    borderRadius: 16,
    elevation: 5,
  },
  infoModal: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    elevation: 4,
  },
  nudgeText: {
    fontSize: 16,
    marginBottom: 16,
  },
  feedbackRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButton: {
    backgroundColor: '#D9534F',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  feedbackText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
