import { useState } from 'react';
import { Map, Shield, Radio } from 'lucide-react';
import TabNavigation, { Tab } from './components/navigation/TabNavigation';
import EnvironmentThreatAO from './pages/EnvironmentalThreatAO';
import ThreatAO from './pages/ThreatAO';
import TrainingNetworkDesign from './pages/TrainingNetworkDesign';

const TABS: Tab[] = [
  { key: 'environment', label: 'Environment & Terrain', icon: <Map size={18} /> },
  { key: 'threat', label: 'Threat & AO', icon: <Shield size={18} /> },
  { key: 'design', label: 'Training Network Design', icon: <Radio size={18} /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('environment');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'environment':
        return <EnvironmentThreatAO />;
      case 'threat':
        return <ThreatAO />;
      case 'design':
        return <TrainingNetworkDesign />;
      default:
        return <EnvironmentThreatAO />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="px-6 py-4">
          <h1 className="text-xl font-bold text-gray-900">NetworkPlanningAI</h1>
          <p className="text-sm text-gray-500">AI-Powered Radio Network Design Assistant</p>
        </div>
      </header>

      {/* Tab Navigation */}
      <TabNavigation
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Main Content */}
      <main className="p-6">
        <div className="max-w-7xl mx-auto">
          {renderTabContent()}
        </div>
      </main>
    </div>
  );
}
