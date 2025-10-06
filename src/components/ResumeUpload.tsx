import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Upload, Button, message, Card, Typography, Alert, List, Tag, Space } from 'antd';
import { UploadOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { ResumeParser } from '../services/resumeParser';
import { addCandidate } from '../store/candidateSlice';
import { v4 as uuidv4 } from 'uuid';

const { Title, Text } = Typography;
const { Dragger } = Upload;

interface ResumeUploadProps {
  onComplete: () => void;
}

const ResumeUpload: React.FC<ResumeUploadProps> = ({ onComplete }) => {
  const dispatch = useDispatch();
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedInfo, setParsedInfo] = useState<any>(null);

  const handleFileUpload = async (file: File) => {
    const fileType = file.name.split('.').pop()?.toLowerCase();
    if (!fileType || !['pdf', 'docx'].includes(fileType)) {
      message.error('Please upload PDF or DOCX file.');
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      message.error('File size must be less than 5MB.');
      return false;
    }

    setIsProcessing(true);
    setParsedInfo(null);
    
    try {
      const parsedResume = await ResumeParser.parseFile(file);
      const validation = ResumeParser.validateParsedInfo(parsedResume);
      
      setParsedInfo({ ...parsedResume, validation });

      const candidateId = uuidv4();
      const newCandidate = {
        id: candidateId,
        name: parsedResume.name,
        email: parsedResume.email,
        phone: parsedResume.phone,
        resumeText: parsedResume.text,
        resumeFile: file,
        score: 0,
        summary: '',
        status: 'pending' as const,
        currentQuestion: 0,
        paused: false,
      };

      dispatch(addCandidate(newCandidate));
      
      if (validation.isValid) {
        message.success('Resume parsed successfully!');
      } else {
        message.warning(`Resume uploaded! Please complete: ${validation.missingFields.join(', ')}`);
      }
      
      onComplete();
    } catch (error) {
      message.error('Error processing resume. Please try again.');
    } finally {
      setIsProcessing(false);
    }
    
    return false;
  };

  const uploadProps = {
    beforeUpload: handleFileUpload,
    accept: '.pdf,.docx',
    multiple: false,
    showUploadList: false,
    disabled: isProcessing,
  };

  const renderParsedInfo = () => {
    if (!parsedInfo) return null;

    const { name, email, phone, validation } = parsedInfo;

    return (
      <Card style={{ marginTop: '20px' }}>
        <Title level={5}>Extracted Information</Title>
        <List
          size="small"
          dataSource={[
            { field: 'Name', value: name, isValid: !!name },
            { field: 'Email', value: email, isValid: !!email },
            { field: 'Phone', value: phone, isValid: !!phone },
          ]}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                avatar={item.isValid ? 
                  <CheckCircleOutlined style={{ color: '#52c41a' }} /> : 
                  <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
                }
                title={
                  <Space>
                    <Text>{item.field}:</Text>
                    <Tag color={item.isValid ? 'success' : 'error'}>
                      {item.isValid ? 'Found' : 'Missing'}
                    </Tag>
                  </Space>
                }
                description={item.isValid ? item.value : 'Will be collected in next step'}
              />
            </List.Item>
          )}
        />

        {!validation.isValid && (
          <Alert
            message="Information Required"
            description={`Please provide: ${validation.missingFields.join(', ')}`}
            type="warning"
            showIcon
            style={{ marginTop: '16px' }}
          />
        )}
      </Card>
    );
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <Title level={3}>Upload Your Resume</Title>
      <Text type="secondary">Upload PDF or DOCX to automatically extract your information</Text>
      
      <Dragger {...uploadProps} style={{ margin: '40px 0' }}>
        <p className="ant-upload-drag-icon">
          <UploadOutlined />
        </p>
        <p className="ant-upload-text">Click or drag file to upload</p>
        <p className="ant-upload-hint">Support for PDF and DOCX files</p>
      </Dragger>

      {isProcessing && <Text type="secondary">Processing resume...</Text>}
      {renderParsedInfo()}
    </div>
  );
};

export default ResumeUpload;