#!/usr/bin/env python3
"""
Script to generate a TypeScript/React project directory structure with stub files.
"""

import os
from pathlib import Path

def create_directory_structure():
    """Create the complete directory structure with stub files."""
    
    # Define the directory structure
    structure = {
        'src/app': ['routes.tsx', 'tabs.ts'],
        'src/components/forms': ['TextField.tsx', 'LatLngInput.tsx', 'MGRSInput.tsx'],
        'src/charts': ['CoverageChart.tsx', 'ConsumptionChart.tsx'],
        'src/map': ['AOPMap.tsx'],
        'src/styling': ['DesignSuggestions.tsx'],
        'src/hooks': ['usePersistentState.ts'],
        'src/lib': ['index.ts'],
        'src/lib/providers': ['openai.ts', 'anthropic.ts', 'prompts.ts'],
        'src/geo': ['mgrs.ts', 'coverage.ts'],
        'src/state': ['scenario.ts'],
        'src/pages': ['EnvironmentalThreatAO.tsx', 'TransformationDesign.tsx'],
        'src/styles': ['globals.css'],
        '.': ['pathloss.ts']
    }
    
    # Stub content templates based on file extensions
    stub_contents = {
        '.tsx': '''import React from 'react';

interface Props {
  // Add your props here
}

const ComponentName: React.FC<Props> = () => {
  return (
    <div>
      {/* Component implementation */}
    </div>
  );
};

export default ComponentName;
''',
        '.ts': '''// Type definitions and utility functions

export interface ExampleInterface {
  // Add your interface properties here
}

export const exampleFunction = () => {
  // Add your function implementation here
};
''',
        '.css': '''/* Global styles */

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
}
'''
    }
    
    def get_component_name(filename):
        """Extract component name from filename for React components."""
        return Path(filename).stem
    
    def get_stub_content(filepath):
        """Get appropriate stub content based on file extension."""
        ext = Path(filepath).suffix
        if ext in stub_contents:
            content = stub_contents[ext]
            if ext == '.tsx':
                component_name = get_component_name(filepath)
                content = content.replace('ComponentName', component_name)
            return content
        return f'// Stub file for {Path(filepath).name}\n'
    
    print("Creating directory structure...")
    
    # Create directories and files
    for directory, files in structure.items():
        # Create directory if it doesn't exist
        if directory != '.':
            Path(directory).mkdir(parents=True, exist_ok=True)
            print(f"Created directory: {directory}")
        
        # Create files with stub content
        for filename in files:
            if directory == '.':
                filepath = Path(filename)
            else:
                filepath = Path(directory) / filename
            
            # Create the file with stub content
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(get_stub_content(filepath))
            
            print(f"Created file: {filepath}")
    
    print("\nDirectory structure created successfully!")
    print("\nGenerated structure:")
    print_directory_tree()

def print_directory_tree(directory='.', prefix='', max_depth=4, current_depth=0):
    """Print a visual representation of the directory tree."""
    if current_depth >= max_depth:
        return
    
    try:
        items = sorted(Path(directory).iterdir(), key=lambda x: (x.is_file(), x.name.lower()))
        
        for i, item in enumerate(items):
            if item.name.startswith('.git') or item.name == '__pycache__':
                continue
                
            is_last = i == len(items) - 1
            current_prefix = '└── ' if is_last else '├── '
            print(f"{prefix}{current_prefix}{item.name}")
            
            if item.is_dir():
                next_prefix = prefix + ('    ' if is_last else '│   ')
                print_directory_tree(item, next_prefix, max_depth, current_depth + 1)
                
    except PermissionError:
        pass

if __name__ == "__main__":
    create_directory_structure()
