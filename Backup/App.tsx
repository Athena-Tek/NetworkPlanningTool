import React, { useState } from 'react';
import { ChevronRight, Download, Eye, Users, Clock, Target, Shield, Radio, MapPin, AlertTriangle } from 'lucide-react';



type BlueforFitness = { high: number; average: number; lower: number };
type BlueforExperience = { veteran: number; intermediate: number; new: number };

type FormData = {
  // Mission Type & Objectives
  trainingFocus: string;
  primaryObjective: string;
  secondaryObjective: string;
  successCriteria: string;

  // Timeline & Duration
  startDate: string;
  startTime: string;
  totalDuration: string;
  preparationPhase: string;
  combatPhase: string;
  consolidationPhase: string;

  // Force Structure
  blueforSize: string;
  blueforFitness: BlueforFitness;
  blueforExperience: BlueforExperience;
  squadLeaders: string;
  medics: string;
  machineGunners: string;
  marksmen: string;
  unitOrg: string;
  opforSize: string;
  opforType: string;

  // Equipment & Weapons
  blueforSmallArms: string;
  blueforHeavyWeapons: string;
  blueforAmmunition: string;
  opforSmallArms: string;
  opforHeavyWeapons: string;
  opforAmmunition: string;
  radioType: string;
  batteryLife: string;

  // Environment & Terrain
  locationType: string;
  weatherTemp: string;
  weatherHumidity: string;
  terrainFeatures: string;
  timeOfDay: string;
  visibility: string;

  // Threat Level
  threatLevel: string;
  casualtyExpectation: string;
  opforTactics: string;
  stressFactor: string;

  // Special Considerations
  safetyProtocols: string;
  medicalSupport: string;
  commInterval: string;
  logistics: string;
};

type NestedParent = 'blueforFitness' | 'blueforExperience';
const CommandersIntentBuilder = () => {
  const [currentSection, setCurrentSection] = useState(0);
  const [formData, setFormData] = useState<FormData>({
    // Mission Type & Objectives
    trainingFocus: '',
    primaryObjective: '',
    secondaryObjective: '',
    successCriteria: '',
    
    // Timeline & Duration
    startDate: '',
    startTime: '',
    totalDuration: '',
    preparationPhase: '',
    combatPhase: '',
    consolidationPhase: '',
    
    // Force Structure
    blueforSize: '',
    blueforFitness: { high: 60, average: 35, lower: 5 },
    blueforExperience: { veteran: 40, intermediate: 50, new: 10 },
        unitOrg: '',
    squadLeaders: '',
    medics: '',
    machineGunners: '',
    marksmen: '',
    opforSize: '',
    opforType: '',
    
    // Equipment & Weapons
    blueforSmallArms: '',
    blueforHeavyWeapons: '',
    blueforAmmunition: '',
    opforSmallArms: '',
    opforHeavyWeapons: '',
    opforAmmunition: '',
    radioType: '',
    batteryLife: '',
    
    // Environment & Terrain
    locationType: '',
    weatherTemp: '',
    weatherHumidity: '',
    terrainFeatures: '',
    timeOfDay: '',
    visibility: '',
    
    // Threat Level
    threatLevel: '',
    casualtyExpectation: '',
    opforTactics: '',
    stressFactor: '',
    
    // Special Considerations
    safetyProtocols: '',
    medicalSupport: '',
    commInterval: '',
    logistics: ''
  });

  const sections = [
    { id: 0, title: "Mission & Objectives", icon: Target },
    { id: 1, title: "Timeline & Duration", icon: Clock },
    { id: 2, title: "Force Structure", icon: Users },
    { id: 3, title: "Equipment & Weapons", icon: Shield },
    { id: 4, title: "Environment & Terrain", icon: MapPin },
    { id: 5, title: "Threat Assessment", icon: AlertTriangle },
    { id: 6, title: "Special Considerations", icon: Radio },
    { id: 7, title: "Preview & Export", icon: Eye }
  ];

  const updateFormData = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedData = <K extends NestedParent, F extends keyof FormData[K]>(parent: K, field: F, value: FormData[K][F]) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const generateCommandersIntent = () => {
    const intent = `COMMANDER'S INTENT - ${formData.trainingFocus.toUpperCase()} TRAINING EXERCISE

MISSION: ${formData.primaryObjective} ${formData.secondaryObjective ? `Secondary: ${formData.secondaryObjective}` : ''}

TIMELINE: Exercise begins ${formData.startTime} hours, ${formData.startDate}, total duration ${formData.totalDuration} hours. Phase 1: Equipment check and movement (${formData.preparationPhase} minutes). Phase 2: High-intensity ${formData.trainingFocus} operations (${formData.combatPhase} minutes). Phase 3: Consolidation and casualty evacuation (${formData.consolidationPhase} minutes).

FORCES: BLUEFOR consists of ${formData.blueforSize} personnel with ${formData.blueforFitness.high}% high fitness, ${formData.blueforFitness.average}% average fitness, ${formData.blueforFitness.lower}% lower fitness personnel. Mixed experience with ${formData.blueforExperience.veteran}% veteran, ${formData.blueforExperience.intermediate}% intermediate, ${formData.blueforExperience.new}% new soldiers. Include ${formData.squadLeaders} squad leaders, ${formData.medics} medics, ${formData.machineGunners} machine gunners, ${formData.marksmen} designated marksmen. OPFOR: ${formData.opforSize} personnel representing ${formData.opforType}.

EQUIPMENT: BLUEFOR equipped with ${formData.blueforSmallArms}, ${formData.blueforHeavyWeapons}, ${formData.blueforAmmunition}. OPFOR uses ${formData.opforSmallArms}, ${formData.opforHeavyWeapons}, ${formData.opforAmmunition}. All units carry ${formData.radioType} radios with ${formData.batteryLife}-hour battery life.

ENVIRONMENT: ${formData.locationType} with ${formData.terrainFeatures}. Weather conditions: ${formData.weatherTemp}°F, ${formData.weatherHumidity}% humidity creating ${formData.stressFactor} physiological stress. ${formData.visibility} visibility. Operations conducted during ${formData.timeOfDay}.

THREAT ASSESSMENT: ${formData.threatLevel} threat level with ${formData.opforTactics}. Expect ${formData.casualtyExpectation} casualty rate. ${formData.stressFactor} stress environment.

SPECIAL CONSIDERATIONS: ${formData.safetyProtocols}. Medical support ${formData.medicalSupport}. Radio communications every ${formData.commInterval} minutes. ${formData.logistics}.

SUCCESS CRITERIA: ${formData.successCriteria}`;

    return intent;
  };

  const renderSection = () => {
    switch(currentSection) {
      case 0: // Mission & Objectives
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Mission Type & Objectives</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Training Focus</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.trainingFocus}
                onChange={(e) => updateFormData('trainingFocus', e.target.value)}
              >
                <option value="">Select training focus...</option>
                <option value="urban assault">Urban Assault Operations</option>
                <option value="convoy operations">Convoy Operations</option>
                <option value="defensive operations">Defensive Operations</option>
                <option value="reconnaissance">Reconnaissance Training</option>
                <option value="medical evacuation">Medical Evacuation</option>
                <option value="marksmanship">Marksmanship Training</option>
                <option value="communication">Communication Procedures</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Primary Objective</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="e.g., Clear and secure residential compound within time limit"
                value={formData.primaryObjective}
                onChange={(e) => updateFormData('primaryObjective', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Secondary Objective (Optional)</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
                placeholder="e.g., Establish casualty collection point and demonstrate medical evacuation procedures"
                value={formData.secondaryObjective}
                onChange={(e) => updateFormData('secondaryObjective', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Success Criteria</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="e.g., Successful clearance of compound, proper employment of supporting fires, effective casualty evacuation procedures"
                value={formData.successCriteria}
                onChange={(e) => updateFormData('successCriteria', e.target.value)}
              />
            </div>
          </div>
        );

      case 1: // Timeline
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Timeline & Duration</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                <input 
                  type="date"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.startDate}
                  onChange={(e) => updateFormData('startDate', e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start Time</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.startTime}
                  onChange={(e) => updateFormData('startTime', e.target.value)}
                >
                  <option value="">Select time...</option>
                  <option value="0600">0600 hours</option>
                  <option value="0800">0800 hours</option>
                  <option value="1000">1000 hours</option>
                  <option value="1400">1400 hours</option>
                  <option value="1800">1800 hours</option>
                  <option value="2000">2000 hours</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Total Duration</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.totalDuration}
                onChange={(e) => updateFormData('totalDuration', e.target.value)}
              >
                <option value="">Select duration...</option>
                <option value="2">2 hours</option>
                <option value="4">4 hours</option>
                <option value="6">6 hours</option>
                <option value="8">8 hours</option>
                <option value="12">12 hours</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Preparation Phase (minutes)</label>
                <input 
                  type="number"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="90"
                  value={formData.preparationPhase}
                  onChange={(e) => updateFormData('preparationPhase', e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Combat Phase (minutes)</label>
                <input 
                  type="number"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="45"
                  value={formData.combatPhase}
                  onChange={(e) => updateFormData('combatPhase', e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Consolidation Phase (minutes)</label>
                <input 
                  type="number"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="30"
                  value={formData.consolidationPhase}
                  onChange={(e) => updateFormData('consolidationPhase', e.target.value)}
                />
              </div>
            </div>
          </div>
        );

      case 2: // Force Structure
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Force Structure & Personnel</h3>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-3">BLUEFOR (Friendly Forces)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Personnel</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="45"
                    value={formData.blueforSize}
                    onChange={(e) => updateFormData('blueforSize', e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unit Organization</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.unitOrg}
                    onChange={(e) => updateFormData('unitOrg', e.target.value)}
                  >
                    <option value="">Select organization...</option>
                    <option value="3 rifle squads">3 rifle squads</option>
                    <option value="2 rifle squads">2 rifle squads</option>
                    <option value="1 reinforced platoon">1 reinforced platoon</option>
                    <option value="Company element">Company element</option>
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-3">Fitness Distribution (%)</label>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">High Fitness</label>
                    <input 
                      type="number"
                      min="0" max="100"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      value={formData.blueforFitness.high}
                      onChange={(e) => updateNestedData('blueforFitness', 'high', parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Average Fitness</label>
                    <input 
                      type="number"
                      min="0" max="100"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      value={formData.blueforFitness.average}
                      onChange={(e) => updateNestedData('blueforFitness', 'average', parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Lower Fitness</label>
                    <input 
                      type="number"
                      min="0" max="100"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      value={formData.blueforFitness.lower}
                      onChange={(e) => updateNestedData('blueforFitness', 'lower', parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Squad Leaders</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.squadLeaders}
                    onChange={(e) => updateFormData('squadLeaders', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Medics</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.medics}
                    onChange={(e) => updateFormData('medics', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Machine Gunners</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.machineGunners}
                    onChange={(e) => updateFormData('machineGunners', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Marksmen</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.marksmen}
                    onChange={(e) => updateFormData('marksmen', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-lg">
              <h4 className="font-semibold text-red-800 mb-3">OPFOR (Opposing Forces)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">OPFOR Size</label>
                  <input 
                    type="number"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="30"
                    value={formData.opforSize}
                    onChange={(e) => updateFormData('opforSize', e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">OPFOR Type</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.opforType}
                    onChange={(e) => updateFormData('opforType', e.target.value)}
                  >
                    <option value="">Select OPFOR type...</option>
                    <option value="experienced insurgent forces">Experienced insurgent forces</option>
                    <option value="conventional enemy forces">Conventional enemy forces</option>
                    <option value="irregular militia">Irregular militia</option>
                    <option value="terrorist cell">Terrorist cell</option>
                    <option value="criminal organization">Criminal organization</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );

      case 3: // Equipment
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Equipment & Weapons</h3>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-3">BLUEFOR Equipment</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Small Arms</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.blueforSmallArms}
                    onChange={(e) => updateFormData('blueforSmallArms', e.target.value)}
                  >
                    <option value="">Select small arms...</option>
                    <option value="M4A1 carbines">M4A1 carbines</option>
                    <option value="M16A4 rifles">M16A4 rifles</option>
                    <option value="HK416 rifles">HK416 rifles</option>
                    <option value="Mixed M4A1/M16A4">Mixed M4A1/M16A4</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Heavy Weapons</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.blueforHeavyWeapons}
                    onChange={(e) => updateFormData('blueforHeavyWeapons', e.target.value)}
                  >
                    <option value="">Select heavy weapons...</option>
                    <option value="M240B machine guns">M240B machine guns</option>
                    <option value="M249 SAW">M249 SAW</option>
                    <option value="M240B and M249 mix">M240B and M249 mix</option>
                    <option value="M240B machine guns, M110 sniper rifles">M240B machine guns, M110 sniper rifles</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ammunition Type</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.blueforAmmunition}
                  onChange={(e) => updateFormData('blueforAmmunition', e.target.value)}
                >
                  <option value="">Select ammunition...</option>
                  <option value="standard 5.56mm ball ammunition">Standard 5.56mm ball ammunition</option>
                  <option value="5.56mm ball and tracer mix">5.56mm ball and tracer mix</option>
                  <option value="5.56mm and 7.62mm mix">5.56mm and 7.62mm mix</option>
                </select>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-lg">
              <h4 className="font-semibold text-red-800 mb-3">OPFOR Equipment</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Small Arms</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.opforSmallArms}
                    onChange={(e) => updateFormData('opforSmallArms', e.target.value)}
                  >
                    <option value="">Select small arms...</option>
                    <option value="AK-74 rifles">AK-74 rifles</option>
                    <option value="AK-47 rifles">AK-47 rifles</option>
                    <option value="Mixed AK variants">Mixed AK variants</option>
                    <option value="M4A1 carbines (captured)">M4A1 carbines (captured)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Heavy Weapons</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.opforHeavyWeapons}
                    onChange={(e) => updateFormData('opforHeavyWeapons', e.target.value)}
                  >
                    <option value="">Select heavy weapons...</option>
                    <option value="PKM machine guns">PKM machine guns</option>
                    <option value="RPK light machine guns">RPK light machine guns</option>
                    <option value="PKM and RPG-7">PKM and RPG-7</option>
                    <option value="Mixed Soviet-era weapons">Mixed Soviet-era weapons</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ammunition</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.opforAmmunition}
                    onChange={(e) => updateFormData('opforAmmunition', e.target.value)}
                  >
                    <option value="">Select ammunition...</option>
                    <option value="7.62mm ammunition">7.62mm ammunition</option>
                    <option value="5.45mm ammunition">5.45mm ammunition</option>
                    <option value="Mixed 7.62mm and 5.45mm">Mixed 7.62mm and 5.45mm</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-800 mb-3">Communications & Technology</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Radio Type</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.radioType}
                    onChange={(e) => updateFormData('radioType', e.target.value)}
                  >
                    <option value="">Select radio type...</option>
                    <option value="PRC-152">PRC-152</option>
                    <option value="PRC-148">PRC-148</option>
                    <option value="SINCGARS">SINCGARS</option>
                    <option value="Standard tactical radios">Standard tactical radios</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Battery Life</label>
                  <select 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.batteryLife}
                    onChange={(e) => updateFormData('batteryLife', e.target.value)}
                  >
                    <option value="">Select battery life...</option>
                    <option value="6">6 hours</option>
                    <option value="8">8 hours</option>
                    <option value="12">12 hours</option>
                    <option value="24">24 hours</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );

      case 4: // Environment
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Environment & Terrain</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Location Type</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.locationType}
                onChange={(e) => updateFormData('locationType', e.target.value)}
              >
                <option value="">Select location type...</option>
                <option value="Multi-story residential compound">Multi-story residential compound</option>
                <option value="Urban city environment">Urban city environment</option>
                <option value="Rural village">Rural village</option>
                <option value="Desert outpost">Desert outpost</option>
                <option value="Forest training area">Forest training area</option>
                <option value="Mountain terrain">Mountain terrain</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Temperature (°F)</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.weatherTemp}
                  onChange={(e) => updateFormData('weatherTemp', e.target.value)}
                >
                  <option value="">Select temperature...</option>
                  <option value="Cold (20-40)">Cold (20-40°F)</option>
                  <option value="Cool (40-60)">Cool (40-60°F)</option>
                  <option value="Moderate (60-80)">Moderate (60-80°F)</option>
                  <option value="Hot (80-100)">Hot (80-100°F)</option>
                  <option value="Very Hot (100+)">Very Hot (100+°F)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Humidity</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.weatherHumidity}
                  onChange={(e) => updateFormData('weatherHumidity', e.target.value)}
                >
                  <option value="">Select humidity...</option>
                  <option value="Low (20-40%)">Low (20-40%)</option>
                  <option value="Moderate (40-60%)">Moderate (40-60%)</option>
                  <option value="High (60-80%)">High (60-80%)</option>
                  <option value="Very High (80%+)">Very High (80%+)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Terrain Features</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="e.g., Buildings ranging 2-4 stories, narrow alleys, courtyards, limited vehicle access points"
                value={formData.terrainFeatures}
                onChange={(e) => updateFormData('terrainFeatures', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time of Day</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.timeOfDay}
                  onChange={(e) => updateFormData('timeOfDay', e.target.value)}
                >
                  <option value="">Select time of day...</option>
                  <option value="daylight hours">Daylight hours</option>
                  <option value="night operations">Night operations</option>
                  <option value="dawn transition">Dawn transition</option>
                  <option value="dusk transition">Dusk transition</option>
                  <option value="mixed day/night">Mixed day/night</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Visibility</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={formData.visibility}
                  onChange={(e) => updateFormData('visibility', e.target.value)}
                >
                  <option value="">Select visibility...</option>
                  <option value="Clear">Clear visibility</option>
                  <option value="Moderate">Moderate visibility</option>
                  <option value="Limited">Limited visibility</option>
                  <option value="Poor">Poor visibility</option>
                  <option value="Obscured">Obscured visibility</option>
                </select>
              </div>
            </div>
          </div>
        );

      case 5: // Threat Assessment
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Threat Level & Intensity</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Threat Level</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.threatLevel}
                onChange={(e) => updateFormData('threatLevel', e.target.value)}
              >
                <option value="">Select threat level...</option>
                <option value="Low">Low threat level</option>
                <option value="Moderate">Moderate threat level</option>
                <option value="High">High threat level</option>
                <option value="Very High">Very High threat level</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Casualty Expectations</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.casualtyExpectation}
                onChange={(e) => updateFormData('casualtyExpectation', e.target.value)}
              >
                <option value="">Select casualty expectation...</option>
                <option value="Light casualties (0-5%)">Light casualties (0-5%)</option>
                <option value="Moderate casualties (5-15%)">Moderate casualties (5-15%)</option>
                <option value="Heavy casualties (15-25%)">Heavy casualties (15-25%)</option>
                <option value="Very heavy casualties (25%+)">Very heavy casualties (25%+)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">OPFOR Tactics</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="e.g., Realistic insurgent tactics including defensive positions, improvised obstacles, and coordinated fire"
                value={formData.opforTactics}
                onChange={(e) => updateFormData('opforTactics', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Stress Factors</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.stressFactor}
                onChange={(e) => updateFormData('stressFactor', e.target.value)}
              >
                <option value="">Select stress level...</option>
                <option value="Low stress">Low stress environment</option>
                <option value="Moderate stress">Moderate stress environment</option>
                <option value="High stress">High stress environment</option>
                <option value="Extreme stress">Extreme stress environment</option>
              </select>
            </div>
          </div>
        );

      case 6: // Special Considerations
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Special Considerations</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Safety Protocols</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
                placeholder="e.g., Standard safety protocols in effect, eye protection required"
                value={formData.safetyProtocols}
                onChange={(e) => updateFormData('safetyProtocols', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Medical Support</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
                placeholder="e.g., Medical support team positioned 300 meters from objective with 3-minute response capability"
                value={formData.medicalSupport}
                onChange={(e) => updateFormData('medicalSupport', e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Communication Intervals</label>
              <select 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.commInterval}
                onChange={(e) => updateFormData('commInterval', e.target.value)}
              >
                <option value="">Select communication interval...</option>
                <option value="5">Every 5 minutes</option>
                <option value="10">Every 10 minutes</option>
                <option value="15">Every 15 minutes</option>
                <option value="30">Every 30 minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Logistics & Other Considerations</label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="e.g., Battery conservation protocols in effect for extended operations phase, hydration discipline required"
                value={formData.logistics}
                onChange={(e) => updateFormData('logistics', e.target.value)}
              />
            </div>
          </div>
        );

      case 7: // Preview
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Commander's Intent Preview</h3>
            
            <div className="bg-gray-50 p-6 rounded-lg border">
              <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed">
                {generateCommandersIntent()}
              </pre>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => {
                  const intent = generateCommandersIntent();
                  navigator.clipboard.writeText(intent);
                  alert('Commander\'s Intent copied to clipboard!');
                }}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Copy to Clipboard
              </button>
              
              <button
                onClick={() => {
                  const intent = generateCommandersIntent();
                  const blob = new Blob([intent], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'commanders-intent.txt';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download as File
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Commander's Intent Builder</h1>
        <p className="text-gray-600">Create comprehensive military training scenarios with guided assistance</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation Sidebar */}
        <div className="lg:w-1/4">
          <div className="bg-gray-50 rounded-lg p-4 sticky top-4">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Sections</h2>
            <nav className="space-y-2">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    onClick={() => setCurrentSection(section.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      currentSection === section.id
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{section.title}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:w-3/4">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            {renderSection()}
            
            <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={() => setCurrentSection(Math.max(0, currentSection - 1))}
                disabled={currentSection === 0}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
                Previous
              </button>
              
              <span className="text-sm text-gray-500">
                {currentSection + 1} of {sections.length}
              </span>
              
              <button
                onClick={() => setCurrentSection(Math.min(sections.length - 1, currentSection + 1))}
                disabled={currentSection === sections.length - 1}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandersIntentBuilder;