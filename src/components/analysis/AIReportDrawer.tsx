import React, { useState, useEffect, useCallback } from 'react';
import { X, Download, Sparkles, FileText, Lightbulb, Target, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

import { accessmodAPI } from '../../services/api';
import { AnalysisResults, AIReportRequest } from '../../../shared/types';

interface AIReportDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  results: AnalysisResults;
}

interface AIReportData {
  report: string;
  insights: string[];
  recommendations: string[];
  generated_at: string;
}

const AIReportDrawer: React.FC<AIReportDrawerProps> = ({ isOpen, onClose, results }) => {
  const [reportData, setReportData] = useState<AIReportData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamedText, setStreamedText] = useState('');

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = 'unset';
      };
    }
  }, [isOpen]);

  const generateReport = useCallback(async () => {
    setIsGenerating(true);
    setStreamedText('');
    
    try {
      const reportRequest: AIReportRequest = {
        analysis_results: results,
        report_type: 'detailed',
        country_context: {
          name: results.country,
          analysis_date: results.analysis_date
        }
      };

      // Simulate streaming by displaying text progressively
      setStreamedText('🔄 Analyzing healthcare accessibility data...\n\n');
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setStreamedText(prev => prev + '🧠 Processing with OpenAI GPT-4...\n\n');
      await new Promise(resolve => setTimeout(resolve, 800));

      const report = await accessmodAPI.generateAIReport(reportRequest);
      
      // Simulate streaming the actual report
        await streamText(report.report);
      
      await streamText('\n\n## Key Insights\n' + report.insights.map((insight, i) => `${i + 1}. ${insight}`).join('\n'));
      
      await streamText('\n\n## Recommendations\n' + report.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n'));
      
      setReportData(report);
      toast.success('AI report generated successfully!');
      
    } catch (error) {
      toast.error('Failed to generate AI report');
      console.error('AI report error:', error);
      setStreamedText('❌ Failed to generate AI report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }, [results]);

  // Generate report when drawer opens
  useEffect(() => {
    if (isOpen && !reportData && !isGenerating) {
      generateReport();
    }
  }, [isOpen, reportData, isGenerating, generateReport]);

  const streamText = async (text: string) => {
    const words = text.split(' ');
    for (let i = 0; i < words.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 30)); // Adjust speed here
      setStreamedText(prev => prev + words[i] + ' ');
    }
  };

  const handleDownload = () => {
    if (!reportData) return;

    const reportContent = `
# AccessMod Analysis Report - ${results.country}

## Analysis Summary
${reportData.report}

## Key Insights
${reportData.insights.map((insight, i) => `${i + 1}. ${insight}`).join('\n')}

## Recommendations
${reportData.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n')}

---
Generated on ${new Date(reportData.generated_at).toLocaleDateString()} using OpenAI GPT-4
AccessMod React - Healthcare Accessibility Analysis
    `.trim();

    const dataUri = 'data:text/plain;charset=utf-8,' + encodeURIComponent(reportContent);
    const exportFileDefaultName = `accessmod-ai-report-${results.country}-${results.analysis_date}.txt`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success('Report downloaded successfully!');
  };

  const handleRegenerate = () => {
    setReportData(null);
    setStreamedText('');
    generateReport();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white shadow-xl z-50 transform transition-transform duration-300 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-pink-600 text-white">
          <div className="flex items-center space-x-3">
            <Sparkles className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-semibold">AI Analysis Report</h2>
              <p className="text-sm text-purple-100">{results.country}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-purple-100 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Action Bar */}
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                {isGenerating ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Generating report...</span>
                  </>
                ) : reportData ? (
                  <>
                    <FileText className="w-4 h-4" />
                    <span>Report generated at {new Date(reportData.generated_at).toLocaleTimeString()}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Ready to generate report</span>
                  </>
                )}
              </div>
              
              {reportData && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleRegenerate}
                    className="flex items-center space-x-1 px-3 py-1.5 text-sm text-purple-600 hover:text-purple-700 border border-purple-200 hover:border-purple-300 rounded-lg transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Regenerate</span>
                  </button>
                  <button
                    onClick={handleDownload}
                    className="flex items-center space-x-1 px-3 py-1.5 text-sm text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Report Content */}
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            {isGenerating || streamedText ? (
              <div className="space-y-4">
                <div className="prose prose-sm max-w-none">
                  <div className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
                    {streamedText}
                    {isGenerating && (
                      <span className="inline-block w-2 h-5 bg-purple-600 animate-pulse ml-1" />
                    )}
                  </div>
                </div>
              </div>
            ) : reportData ? (
              <div className="space-y-6">
                {/* Summary */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <h3 className="font-semibold text-blue-900">Analysis Summary</h3>
                  </div>
                  <div className="prose prose-sm max-w-none text-blue-800">
                    <div className="whitespace-pre-wrap">{reportData.report}</div>
                  </div>
                </div>

                {/* Insights */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <Lightbulb className="w-5 h-5 text-yellow-600" />
                    <h3 className="font-semibold text-yellow-900">Key Insights</h3>
                  </div>
                  <ul className="space-y-2">
                    {reportData.insights.map((insight, index) => (
                      <li key={index} className="flex items-start space-x-2 text-yellow-800">
                        <span className="flex-shrink-0 w-5 h-5 bg-yellow-200 text-yellow-800 rounded-full text-xs flex items-center justify-center font-medium mt-0.5">
                          {index + 1}
                        </span>
                        <span className="text-sm leading-relaxed">{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recommendations */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <Target className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-900">Recommendations</h3>
                  </div>
                  <ul className="space-y-2">
                    {reportData.recommendations.map((recommendation, index) => (
                      <li key={index} className="flex items-start space-x-2 text-green-800">
                        <span className="flex-shrink-0 w-5 h-5 bg-green-200 text-green-800 rounded-full text-xs flex items-center justify-center font-medium mt-0.5">
                          {index + 1}
                        </span>
                        <span className="text-sm leading-relaxed">{recommendation}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Metadata */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="text-xs text-gray-500 space-y-1">
                    <p>Generated using OpenAI GPT-4</p>
                    <p>Report created: {new Date(reportData.generated_at).toLocaleString()}</p>
                    <p>Analysis for: {results.country} ({results.analysis_date})</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Sparkles className="w-12 h-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Generate AI Report</h3>
                <p className="text-gray-600 mb-4">
                  Click the button below to generate an intelligent analysis report for {results.country}.
                </p>
                <button
                  onClick={generateReport}
                  className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Report</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AIReportDrawer;