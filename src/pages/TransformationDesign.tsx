import { usePersistentState } from '../hooks/usePersistentState';
import DesignSuggestions from '../components/training/DesignSuggestions';

export default function TrainingNetworkDesign(){
  const [scenario] = usePersistentState('scenario', {});
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Training Network Design</h2>
      <DesignSuggestions scenario={scenario} />
    </div>
  );
}
