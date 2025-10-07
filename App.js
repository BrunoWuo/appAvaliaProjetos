import React, { useState, useEffect } from 'react';
import {  
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from './lib/supabase';




// --- DADOS DOS CRITÉRIOS DE AVALIAÇÃO ---
const CRITERIA = [
  { id: 'c1', text: 'Clareza e Relevância do Problema', description: 'O projeto aborda um problema claro, importante e atual?' },
  { id: 'c2', text: 'Objetivos', description: 'Os objetivos são bem definidos, realistas e coerentes com o tema?' },
  { id: 'c3', text: 'Fundamentação Teórica', description: 'Há embasamento teórico adequado e bem utilizado?' },
  { id: 'c4', text: 'Metodologia', description: 'A metodologia é clara, viável e bem aplicada?' },
  { id: 'c5', text: 'Criatividade e Inovação', description: 'O projeto apresenta ideias criativas, originais ou inovadoras?' },
  { id: 'c6', text: 'Relevância Social', description: 'O projeto contribui para a solução de problemas reais da comunidade?' },
  { id: 'c7', text: 'Apresentação', description: 'Clareza, domínio do conteúdo e envolvimento dos participantes na apresentação?' },
  { id: 'c8', text: 'Organização e Estética do Espaço', description: 'O espaço do projeto está organizado e visualmente atrativo?' },
  { id: 'c9', text: 'Aplicabilidade', description: 'O projeto tem potencial de aplicação prática no cotidiano ou em políticas públicas?' },
  { id: 'c10', text: 'Trabalho em Equipe', description: 'O grupo demonstrou colaboração, divisão de tarefas e cooperação?' },
];

const OPTIONS = [
  { label: 'Regular', value: 0.10 },
  { label: 'Bom', value: 0.20 },
  { label: 'Ótimo', value: 0.30 },
];

// --- COMPONENTE PRINCIPAL DO APP ---
export default function App() {
  const [profName, setProfName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [obs, setObs] = useState('');
  const [scores, setScores] = useState({});
  const [totalScore, setTotalScore] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Calcula a pontuação total sempre que as notas mudarem
  useEffect(() => {
    const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
    setTotalScore(total);
  }, [scores]);

  // Função para lidar com a seleção de uma opção de avaliação
  const handleSelectScore = (criterionId, value) => {
    setScores(prevScores => ({
      ...prevScores,
      [criterionId]: value,
    }));
  };
  
  // Reseta o formulário para uma nova avaliação
  const resetForm = () => {
    setProfName('');
    setGroupName('');
    setObs('');
    setScores({});
    setTotalScore(0);
  };

  // Função para enviar os dados para o Supabase
  const handleSubmit = async () => {
    // Validação dos campos
     if (!profName.trim()) {
      Alert.alert('Erro', 'Por favor, insira o nome do avaliador.');
      return;
    }
    if (!groupName.trim()) {
      Alert.alert('Erro', 'Por favor, insira o nome do grupo.');
      return;
    }
    if (Object.keys(scores).length < CRITERIA.length) {
      Alert.alert('Erro', 'Por favor, avalie todos os 10 critérios.');
      return;
    }
    
    // Alerta de confirmação
    Alert.alert(
      'Confirmar Envio',
      `Você está prestes a enviar a avaliação para o grupo "${groupName}" com nota final ${totalScore.toFixed(2)}. Deseja continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Confirmar', onPress: async () => {
            setIsLoading(true);

            // Validação extra: certificar que cada nota está dentro dos valores permitidos
            const allowedValues = OPTIONS.map(o => o.value);
            for (const c of CRITERIA) {
              const v = scores[c.id];
              if (typeof v !== 'number' || !allowedValues.includes(v)) {
                setIsLoading(false);
                Alert.alert('Erro', `Nota inválida para: ${c.text}`);
                return;
              }
            }

            // Monta o objeto que será salvo no banco (mapeando para a tabela 'avaliacoes')
            const evaluationData = {
              grupo: groupName.trim(),
              avaliador: profName.trim(),
              criterio1: Number((scores['c1'] ?? 0).toFixed(2)),
              criterio2: Number((scores['c2'] ?? 0).toFixed(2)),
              criterio3: Number((scores['c3'] ?? 0).toFixed(2)),
              criterio4: Number((scores['c4'] ?? 0).toFixed(2)),
              criterio5: Number((scores['c5'] ?? 0).toFixed(2)),
              criterio6: Number((scores['c6'] ?? 0).toFixed(2)),
              criterio7: Number((scores['c7'] ?? 0).toFixed(2)),
              criterio8: Number((scores['c8'] ?? 0).toFixed(2)),
              criterio9: Number((scores['c9'] ?? 0).toFixed(2)),
              criterio10: Number((scores['c10'] ?? 0).toFixed(2)),
              total: Number(totalScore.toFixed(2)),
              obs: obs.trim() || null,
            };

            // Insere os dados na tabela 'avaliacoes' do Supabase
            try {
              const { data, error } = await supabase
                .from('avaliacoes')
                .insert([evaluationData]);

              setIsLoading(false);

              if (error) {
                console.error('Erro ao salvar avaliação:', error);
                Alert.alert('Erro', 'Ocorreu um erro ao salvar a avaliação. Verifique o console.');
                return;
              }

              console.log('Avaliação salva:', data);
              Alert.alert('Sucesso!', 'Avaliação enviada com sucesso.', [
                { text: 'OK', onPress: resetForm }
              ]);
            } catch (ex) {
              setIsLoading(false);
              console.error('Exceção ao salvar avaliação:', ex);
              Alert.alert('Erro', 'Erro inesperado ao salvar a avaliação. Veja o console.');
            }
        }},
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Avaliação de Projetos</Text>
      </View>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Campo para o nome do grupo */}
        <View style={styles.card}>
            <Text style={styles.cardTitle}>Avaliador</Text>
            <TextInput
                style={styles.input}
                placeholder="Digite o nome do avaliador"
                placeholderTextColor="#999"
                value={profName}
                onChangeText={setProfName}
            />
        </View>
         <View style={styles.card}>
            <Text style={styles.cardTitle}>Grupo</Text>
            <TextInput
                style={styles.input}
                placeholder="Digite o nome do grupo avaliado"
                placeholderTextColor="#999"
                value={groupName}
                onChangeText={setGroupName}
            />
        </View>

        {/* Lista de critérios */}
        {CRITERIA.map((criterion, index) => (
          <View key={criterion.id} style={styles.card}>
            <Text style={styles.cardTitle}>{index + 1}. {criterion.text}</Text>
            <Text style={styles.cardDescription}>{criterion.description}</Text>
            <View style={styles.optionsContainer}>
              {OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.label}
                  style={[
                    styles.optionButton,
                    scores[criterion.id] === option.value && styles.optionButtonSelected
                  ]}
                  onPress={() => handleSelectScore(criterion.id, option.value)}
                >
                  <Text style={[
                      styles.optionButtonText,
                      scores[criterion.id] === option.value && styles.optionButtonTextSelected
                  ]}>
                    {option.label} ({option.value.toFixed(2)})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

           <View style={styles.card}>
            <Text style={styles.cardTitle}>Observação</Text>
            <TextInput
                style={styles.input}
                placeholder="Observação do grupo avaliado"
                placeholderTextColor="#999"
                value={obs}
                onChangeText={setObs}
            />
        </View>
      </ScrollView>
      

      {/* Rodapé com a nota final e o botão de envio */}
      <View style={styles.footer}>
        <View style={styles.totalScoreContainer}>
            <Text style={styles.totalScoreLabel}>Nota Final:</Text>
            <Text style={styles.totalScoreValue}>{totalScore.toFixed(2)}</Text>
        </View>
        <TouchableOpacity 
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]} 
            onPress={handleSubmit}
            disabled={isLoading}
        >
            {isLoading ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <Text style={styles.submitButtonText}>Enviar Avaliação</Text>
            )}
        </TouchableOpacity>
      </View>

    
    </SafeAreaView>
  );
}

// --- ESTILOS DO APLICATIVO ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#004A8D',
  },
  header: {
    backgroundColor: '#FDC180',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0F0F0f',
    textAlign: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120, // Espaço para o rodapé fixo
  },
  card: {
    backgroundColor: '#FDC180',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2d2d2d'
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F0f0f',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#2d2d2d',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#FFFFFF',
    color: '#252525',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#444'
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F7941D',
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFF'
  },
  optionButtonSelected: {
    backgroundColor: '#228630',
    borderColor: '#228630',
  },
  optionButtonText: {
    color: '#FFF',
    fontWeight: '500',
  },
  optionButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FDC180',
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#333',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalScoreContainer:{
    alignItems: 'flex-start',
  },
  totalScoreLabel:{
    color: '#0f0f0f',
    fontSize: 14,
  },
  totalScoreValue:{
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#F7941D',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#555',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

