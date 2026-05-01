import React, { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null 
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] 捕获到错误:', error);
    console.error('[ErrorBoundary] 错误详情:', errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    console.log('[ErrorBoundary] 重置错误状态');
    this.setState({ 
      hasError: false, 
      error: null, 
      errorInfo: null 
    });
    
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary-content">
            <AlertTriangle size={64} className="error-boundary-icon" />
            <h2 className="error-boundary-title">应用出现意外错误</h2>
            <p className="error-boundary-message">
              {this.state.error?.message || '发生了未知错误'}
            </p>
            {this.state.error?.stack && (
              <details className="error-boundary-details">
                <summary>查看详细错误信息</summary>
                <pre>{this.state.error.stack}</pre>
              </details>
            )}
            <button 
              className="error-boundary-button"
              onClick={this.handleReset}
            >
              <RefreshCw size={16} />
              尝试重置
            </button>
            <p className="error-boundary-hint">
              如果问题持续，请打开开发者工具（F12）查看控制台错误信息
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;