import React, { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Table, Typography, Input, Tag, Modal, List, Descriptions, Badge, Button, Space, Progress, Empty, Divider } from 'antd';
import { SearchOutlined, EyeOutlined, MessageOutlined, UserOutlined, SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons';
import { RootState } from '../store';
import { Candidate, ChatMessage, Question } from '../types';
import DataBackup from '../components/DataBackup';

const { Title, Text } = Typography;
const { Search } = Input;

const InterviewerTab: React.FC = () => {
  const { candidates, chatMessages } = useSelector((state: RootState) => state.candidates);
  const [searchText, setSearchText] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'chat' | 'summary'>('profile');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filteredAndSortedCandidates = useMemo(() => {
    const filtered = candidates.filter(candidate =>
      candidate.name.toLowerCase().includes(searchText.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchText.toLowerCase())
    );

    const completedInterviews = filtered.filter(candidate => candidate.status === 'completed');

    return completedInterviews.sort((a, b) => {
      return sortOrder === 'desc' ? b.score - a.score : a.score - b.score;
    });
  }, [candidates, searchText, sortOrder]);

  const getCandidateMessages = (candidateId: string): ChatMessage[] => {
    return chatMessages[candidateId] || [];
  };

  const handleViewDetails = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setActiveTab('profile');
    setIsModalVisible(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in-progress': return 'processing';
      default: return 'default';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'green';
    if (score >= 6) return 'orange';
    return 'red';
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleDateString();
  };

  const columns = [
    {
      title: 'Candidate',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Candidate) => (
        <Space>
          <UserOutlined />
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{name}</div>
            <Text type="secondary" style={{ fontSize: '11px' }}>{record.email}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: (
        <Space>
          Score
          <Button
            type="text"
            size="small"
            icon={sortOrder === 'desc' ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
          />
        </Space>
      ),
      dataIndex: 'score',
      key: 'score',
      render: (score: number) => (
        <Space>
          <Progress percent={score * 10} size="small" strokeColor={getScoreColor(score)} format={() => `${score.toFixed(1)}`} />
          <Tag color={getScoreColor(score)}>{score.toFixed(1)}</Tag>
        </Space>
      ),
      width: 100,
    },
    {
      title: 'Date',
      key: 'date',
      render: (record: Candidate) => <Text style={{ fontSize: '11px' }}>{formatDate(record.startTime)}</Text>,
      width: 120,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (record: Candidate) => (
        <Button icon={<EyeOutlined />} onClick={() => handleViewDetails(record)} size="small">
          View
        </Button>
      ),
      width: 80,
    },
  ];

  const renderProfileTab = () => (
    <Descriptions bordered column={1} size="small">
      <Descriptions.Item label="Name">{selectedCandidate?.name}</Descriptions.Item>
      <Descriptions.Item label="Email">{selectedCandidate?.email}</Descriptions.Item>
      <Descriptions.Item label="Phone">{selectedCandidate?.phone}</Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={getStatusColor(selectedCandidate?.status || '')}>{selectedCandidate?.status}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Score">
        <Space>
          <Progress percent={(selectedCandidate?.score || 0) * 10} strokeColor={getScoreColor(selectedCandidate?.score || 0)} />
          <Tag color={getScoreColor(selectedCandidate?.score || 0)}>{(selectedCandidate?.score || 0).toFixed(1)}</Tag>
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Date">{formatDate(selectedCandidate?.startTime)}</Descriptions.Item>
    </Descriptions>
  );

  const renderChatTab = () => {
    const messages = selectedCandidate ? getCandidateMessages(selectedCandidate.id) : [];
    return (
      <div style={{ maxHeight: '400px', overflow: 'auto' }}>
        <Title level={5}>Interview Conversation</Title>
        {messages.length > 0 ? (
          <List
            dataSource={messages}
            renderItem={(message) => (
              <List.Item style={{ padding: '4px 0' }}>
                <div style={{
                  padding: '8px',
                  borderRadius: '6px',
                  background: message.type === 'user' ? '#1890ff' : '#f0f0f0',
                  color: message.type === 'user' ? 'white' : 'black',
                  width: '100%',
                }}>
                  <Text style={{ whiteSpace: 'pre-wrap', fontSize: '12px' }}>{message.content}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: '10px' }}>
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </Text>
                </div>
              </List.Item>
            )}
          />
        ) : (
          <Empty description="No chat messages" />
        )}
      </div>
    );
  };

  const renderSummaryTab = () => (
    <div>
      <Title level={5}>AI Assessment</Title>
      <Text style={{ whiteSpace: 'pre-wrap' }}>{selectedCandidate?.summary || 'No summary available'}</Text>
    </div>
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '16px' }}>
        <Search
          placeholder="Search candidates..."
          onSearch={setSearchText}
          style={{ marginBottom: '12px' }}
        />
        
        <DataBackup />
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text type="secondary">{filteredAndSortedCandidates.length} completed interviews</Text>
          <Text type="secondary">Sort: {sortOrder === 'desc' ? 'High to Low' : 'Low to High'}</Text>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <Table
          columns={columns}
          dataSource={filteredAndSortedCandidates.map(candidate => ({ ...candidate, key: candidate.id }))}
          pagination={{ pageSize: 5 }}
          locale={{ emptyText: 'No completed interviews' }}
          size="small"
        />
      </div>

      <Modal
        title={<Space><UserOutlined />{selectedCandidate?.name}</Space>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={[<Button key="close" onClick={() => setIsModalVisible(false)}>Close</Button>]}
        width={700}
      >
        <div style={{ marginBottom: '16px' }}>
          <Space>
            <Button
              type={activeTab === 'profile' ? 'primary' : 'default'}
              icon={<UserOutlined />}
              onClick={() => setActiveTab('profile')}
              size="small"
            >
              Profile
            </Button>
            <Button
              type={activeTab === 'chat' ? 'primary' : 'default'}
              icon={<MessageOutlined />}
              onClick={() => setActiveTab('chat')}
              size="small"
            >
              Chat
            </Button>
            <Button
              type={activeTab === 'summary' ? 'primary' : 'default'}
              onClick={() => setActiveTab('summary')}
              size="small"
            >
              Summary
            </Button>
          </Space>
        </div>

        {activeTab === 'profile' && renderProfileTab()}
        {activeTab === 'chat' && renderChatTab()}
        {activeTab === 'summary' && renderSummaryTab()}
      </Modal>
    </div>
  );
};

export default InterviewerTab;