import type { SectionProps } from "./TemplateRegistry";

// Default fallback section component
export const DefaultSection = ({ data, className = "" }: SectionProps) => {
  return (
    <div className={`default-section p-8 text-center bg-gray-50 dark:bg-gray-800 rounded-lg ${className}`} data-testid="default-section">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Section Not Found
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          The section type "{data?.type || 'unknown'}" is not available.
        </p>
        <div className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 p-4 rounded">
          <strong>Section ID:</strong> {data?.id || 'N/A'}<br />
          <strong>Section Type:</strong> {data?.type || 'unknown'}<br />
          <strong>Data Available:</strong> {data ? 'Yes' : 'No'}
        </div>
      </div>
    </div>
  );
};