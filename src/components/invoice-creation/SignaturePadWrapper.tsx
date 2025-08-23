
import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import SignaturePad from 'signature_pad';

interface SignaturePadWrapperProps {
  canvasProps?: React.CanvasHTMLAttributes<HTMLCanvasElement>;
}

export interface SignaturePadRef {
  clear: () => void;
  isEmpty: () => boolean;
  toDataURL: (type?: string, quality?: number) => string;
}

const SignaturePadWrapper = forwardRef<SignaturePadRef, SignaturePadWrapperProps>(({ canvasProps }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signaturePadRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const canvas = canvasRef.current;
      
      const resizeCanvas = () => {
          const { width, height } = canvas.getBoundingClientRect();
          if (width === 0 || height === 0) return;
          canvas.width = width * ratio;
          canvas.height = height * ratio;
          const ctx = canvas.getContext("2d");
          ctx?.scale(ratio, ratio);
          const data = signaturePadRef.current?.toData();
          if (signaturePadRef.current) {
            signaturePadRef.current.clear();
            if(data) {
                signaturePadRef.current.fromData(data);
            }
          }
      };
      
      window.addEventListener('resize', resizeCanvas);
      resizeCanvas();
      
      signaturePadRef.current = new SignaturePad(canvas, {
        backgroundColor: 'rgb(255, 255, 255)'
      });

      return () => {
        window.removeEventListener('resize', resizeCanvas);
        signaturePadRef.current?.off();
      };
    }
  }, []);

  useImperativeHandle(ref, () => ({
    clear: () => {
      signaturePadRef.current?.clear();
    },
    isEmpty: () => {
      return signaturePadRef.current?.isEmpty() ?? true;
    },
    toDataURL: (type = 'image/png', quality?: number) => {
      if (signaturePadRef.current?.isEmpty()) {
        return '';
      }
      return signaturePadRef.current?.toDataURL(type, quality) ?? '';
    },
  }));

  return <canvas ref={canvasRef} {...canvasProps} style={{width: '100%', height: '100%'}} />;
});

export default SignaturePadWrapper;
