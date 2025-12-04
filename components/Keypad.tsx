import React from 'react';
import { Delete, CornerDownLeft } from 'lucide-react';

interface KeypadProps {
  onKeyPress: (key: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
  disabled?: boolean;
}

const Keypad: React.FC<KeypadProps> = ({ onKeyPress, onDelete, onSubmit, disabled }) => {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'];

  const buttonClass = "h-16 w-full rounded-2xl bg-white border border-gray-200 shadow-sm text-2xl font-medium text-gray-900 active:scale-95 transition-all duration-100 flex items-center justify-center hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 disabled:opacity-50 disabled:pointer-events-none no-tap-highlight select-none";
  
  const actionButtonClass = "h-16 w-full rounded-2xl bg-gray-900 text-white shadow-md active:scale-95 transition-all duration-100 flex items-center justify-center hover:bg-gray-800 disabled:opacity-50 disabled:pointer-events-none";

  return (
    <div className="grid grid-cols-3 gap-3 w-full max-w-sm mx-auto">
      {keys.map((key, index) => {
        if (key === '') {
          // Empty slot for alignment, can act as a clear or specific function if needed, 
          // currently using it for Delete to keep standard layout
          return (
             <button
              key={`empty-${index}`}
              onClick={onDelete}
              disabled={disabled}
              className={`${buttonClass} text-gray-500`}
              aria-label="Backspace"
            >
              <Delete size={24} strokeWidth={2} />
            </button>
          );
        }
        return (
          <button
            key={key}
            onClick={() => onKeyPress(key)}
            disabled={disabled}
            className={buttonClass}
          >
            {key}
          </button>
        );
      })}
      
      {/* Submit Button */}
      <button
        onClick={onSubmit}
        disabled={disabled}
        className={actionButtonClass}
        aria-label="Submit"
      >
        <CornerDownLeft size={28} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default Keypad;