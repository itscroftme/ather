'use client';
import { FaCheck, FaTimes, FaExclamationTriangle, FaInfo } from 'react-icons/fa';
type ToastType = 'success' | 'error' | 'warning' | 'info';
export function ToastCard({ type, message, onClose }: {
    type: ToastType;
    message: string;
    onClose?: () => void;
}) {
    const Icon = type === 'success' ? FaCheck : type === 'error' ? FaTimes : type === 'warning' ? FaExclamationTriangle : FaInfo;
    return (<div className={`ather-toast ather-toast-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon className="ather-toast-symbol" aria-hidden="true"/>
      <p className="ather-toast-message">{message}</p>
      {onClose && (<button type="button" className="ather-toast-close" aria-label="Dismiss notification" onClick={onClose}>
          <FaTimes aria-hidden="true"/>
        </button>)}
    </div>);
}
