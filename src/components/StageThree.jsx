import React, { useState, useCallback } from 'react';
import RoomViewer from './RoomViewer';
import FurnitureSidebar from './FurnitureSidebar';
import VoiceCommandButton from './VoiceCommandButton';
import { useUndoRedo } from '../hooks/useUndoRedo';
import { analyzeFurniture, generatePlacement, parseVoiceCommand } from '../hooks/useGemini';
import { fileToBase64 } from '../utils/imageUtils';
import { speakText, generateConfirmationMessage } from '../utils/elevenLabsUtils';
import './StageThree.css';

export default function StageThree({ roomAnalysis, furnitureAnalysis, placement, onReset }) {
  const [furnitureList, setFurnitureList] = useState(
    furnitureAnalysis && placement ? [{
      id: Date.now(),
      analysis: furnitureAnalysis,
      placement: {
        ...placement,
        scale: placement.scale || 1,  // Ensure scale exists
        y: placement.y || 0  // Ensure y exists
      }
    }] : []
  );
  
  const [isAddingFurniture, setIsAddingFurniture] = useState(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState(null);

  console.log('🏠 StageThree render - furniture count:', furnitureList.length);

  // Initialize undo/redo with current furniture list
  const {
    currentState: furnitureState,
    pushState,
    undo,
    redo,
    canUndo,
    canRedo
  } = useUndoRedo(furnitureList);

  // REMOVED: The problematic sync that was causing constant reloads
  // React.useEffect(() => {
  //   setFurnitureList(furnitureState);
  // }, [furnitureState]);

  const handleAddFurniture = useCallback(async (fileOrPreset) => {
    console.log('➕ Adding furniture:', fileOrPreset);
    setIsAddingFurniture(true);
    
    try {
      let newFurnitureAnalysis;
      let newPlacement;

      if (typeof fileOrPreset === 'string') {
        // Preset furniture (chair, table, etc.)
        newFurnitureAnalysis = {
          selectedModel: fileOrPreset,
          style: roomAnalysis.style,
          material: fileOrPreset === 'chair' ? 'Fabric' : 'Wood',
          primaryColor: roomAnalysis.palette[0],
          secondaryColor: roomAnalysis.palette[1],
          width: fileOrPreset === 'chair' ? 0.55 : 1.2,
          height: fileOrPreset === 'chair' ? 0.9 : 0.75,
          depth: fileOrPreset === 'chair' ? 0.55 : 0.7,
          roughness: 0.75,
          metalness: 0.0
        };

        // Generate random placement with default scale
        newPlacement = {
          x: (Math.random() - 0.5) * 4,
          y: 0,
          z: (Math.random() - 0.5) * 4,
          rotationY: Math.random() * Math.PI * 2,
          scale: 1,  // Default scale
          harmony: 85,
          narrative: `${fileOrPreset.charAt(0).toUpperCase() + fileOrPreset.slice(1)} added to the room.`
        };
      } else {
        // File upload - analyze with Gemini
        const base64 = await fileToBase64(fileOrPreset);
        newFurnitureAnalysis = await analyzeFurniture(base64);
        newPlacement = await generatePlacement(roomAnalysis, newFurnitureAnalysis);
        // Ensure scale exists
        if (!newPlacement.scale) {
          newPlacement.scale = 1;
        }
        if (newPlacement.y === undefined) {
          newPlacement.y = 0;
        }
      }

      const newFurniture = {
        id: Date.now(),
        analysis: newFurnitureAnalysis,
        placement: newPlacement
      };

      console.log('  ✅ New furniture created with scale:', newPlacement.scale);
      const updatedList = [...furnitureList, newFurniture];
      setFurnitureList(updatedList);
      pushState(updatedList);
      
    } catch (error) {
      console.error('❌ Error adding furniture:', error);
    } finally {
      setIsAddingFurniture(false);
    }
  }, [furnitureList, roomAnalysis, pushState]);

  const handleFurnitureUpdate = useCallback((updatedList) => {
    console.log('💾 Furniture updated - count:', updatedList.length);
    setFurnitureList(updatedList);
    pushState(updatedList);
  }, [pushState]);

  const handleUndo = useCallback(() => {
    console.log('⏪ Undo');
    if (canUndo) {
      setFurnitureList(furnitureState);
      undo();
    }
  }, [canUndo, undo, furnitureState]);

  const handleRedo = useCallback(() => {
    console.log('⏩ Redo');
    if (canRedo) {
      setFurnitureList(furnitureState);
      redo();
    }
  }, [canRedo, redo, furnitureState]);

  // Handle keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Voice command handler
  const handleVoiceCommand = useCallback(async (transcript) => {
    console.log('🎤 Voice command received:', transcript);
    console.log('📋 Current furniture list:', furnitureList);
    
    try {
      // Parse the command with Gemini
      const command = await parseVoiceCommand(transcript, furnitureList);
      console.log('🤖 Parsed command:', command);

      // Check confidence threshold
      if (command.confidence < 0.5) {
        console.warn('⚠️ Low confidence:', command.confidence);
        throw new Error(command.message || 'Command not understood clearly');
      }

      console.log('✅ Executing action:', command.action, 'on target:', command.target, 'with value:', command.value);

      // Execute the command
      switch (command.action) {
        case 'scale': {
          console.log('📏 Scale command');
          if (!command.target) {
            throw new Error('No furniture specified for scaling');
          }
          
          console.log('🔍 Looking for furniture:', command.target);
          const furniture = furnitureList.find(f => {
            const match = f.id === command.target ||
                         f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase());
            console.log(`  Checking ${f.analysis.selectedModel} (ID: ${f.id}):`, match);
            return match;
          });
          
          if (!furniture) {
            console.error('❌ Furniture not found:', command.target);
            throw new Error(`Could not find ${command.target}`);
          }

          // Handle relative vs absolute scaling
          const currentScale = furniture.placement.scale || 1;
          const newScale = command.relative
            ? currentScale * command.value
            : command.value;

          console.log('✅ Found furniture:', furniture.analysis.selectedModel, 'Current scale:', currentScale, 'New scale:', newScale);
          const updatedList = furnitureList.map(f =>
            f.id === furniture.id
              ? { ...f, placement: { ...f.placement, scale: newScale } }
              : f
          );
          
          console.log('💾 Updating furniture list');
          handleFurnitureUpdate(updatedList);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          console.log('✅ Scale command completed');
          break;
        }

        case 'rotate': {
          if (!command.target) {
            throw new Error('No furniture specified for rotation');
          }
          
          const furniture = furnitureList.find(f =>
            f.id === command.target ||
            f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase())
          );
          
          if (!furniture) {
            throw new Error(`Could not find ${command.target}`);
          }

          // Convert degrees to radians
          const rotationRadians = (command.value * Math.PI) / 180;
          
          // Handle relative vs absolute rotation
          const currentRotation = furniture.placement.rotationY || 0;
          const newRotation = command.relative
            ? currentRotation + rotationRadians
            : rotationRadians;
          
          const updatedList = furnitureList.map(f =>
            f.id === furniture.id
              ? { ...f, placement: { ...f.placement, rotationY: newRotation } }
              : f
          );
          
          handleFurnitureUpdate(updatedList);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          break;
        }

        case 'move': {
          if (!command.target) {
            throw new Error('No furniture specified for moving');
          }
          
          const furniture = furnitureList.find(f =>
            f.id === command.target ||
            f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase())
          );
          
          if (!furniture) {
            throw new Error(`Could not find ${command.target}`);
          }

          // command.value should be { x, z } from Gemini
          // If value is null, provide default movement of 1 unit
          const moveValue = command.value || { x: 1, z: 0 };
          
          // Handle relative vs absolute positioning
          const currentX = furniture.placement.x || 0;
          const currentZ = furniture.placement.z || 0;
          
          const newX = command.relative
            ? currentX + (moveValue.x || 0)
            : (moveValue.x ?? currentX);
          
          const newZ = command.relative
            ? currentZ + (moveValue.z || 0)
            : (moveValue.z ?? currentZ);
          
          const updatedList = furnitureList.map(f =>
            f.id === furniture.id
              ? {
                  ...f,
                  placement: {
                    ...f.placement,
                    x: newX,
                    z: newZ
                  }
                }
              : f
          );
          
          handleFurnitureUpdate(updatedList);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          break;
        }

        case 'height': {
          if (!command.target) {
            throw new Error('No furniture specified for height adjustment');
          }
          
          const furniture = furnitureList.find(f =>
            f.id === command.target ||
            f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase())
          );
          
          if (!furniture) {
            throw new Error(`Could not find ${command.target}`);
          }

          // Handle relative vs absolute height adjustment
          // Default to 0.5m if no value specified
          const heightValue = command.value !== null && command.value !== undefined
            ? command.value
            : 0.5;
          
          const currentY = furniture.placement.y || 0;
          const newY = command.relative
            ? currentY + heightValue
            : heightValue;

          const updatedList = furnitureList.map(f =>
            f.id === furniture.id
              ? { ...f, placement: { ...f.placement, y: newY } }
              : f
          );
          
          handleFurnitureUpdate(updatedList);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          break;
        }

        case 'delete': {
          if (!command.target) {
            throw new Error('No furniture specified for deletion');
          }
          
          const furniture = furnitureList.find(f =>
            f.id === command.target ||
            f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase())
          );
          
          if (!furniture) {
            throw new Error(`Could not find ${command.target}`);
          }

          const updatedList = furnitureList.filter(f => f.id !== furniture.id);
          handleFurnitureUpdate(updatedList);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          break;
        }

        case 'select': {
          if (!command.target) {
            throw new Error('No furniture specified for selection');
          }
          
          const furniture = furnitureList.find(f =>
            f.id === command.target ||
            f.analysis.selectedModel.toLowerCase().includes(command.target.toLowerCase())
          );
          
          if (!furniture) {
            throw new Error(`Could not find ${command.target}`);
          }

          setSelectedFurnitureId(furniture.id);
          
          // Speak confirmation
          const confirmationMsg = generateConfirmationMessage(command, furniture.analysis.selectedModel);
          await speakText(confirmationMsg);
          
          break;
        }

        default:
          throw new Error(command.message || 'Unknown command');
      }

    } catch (error) {
      console.error('❌ Voice command error:', error);
      throw error; // Re-throw to show in UI
    }
  }, [furnitureList, handleFurnitureUpdate]);

  return (
    <div className="stage-container fade-in">
      <FurnitureSidebar
        onAddFurniture={handleAddFurniture}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      <div className="stage-content-wide with-sidebar">
        <div className="stage-header">
          <h1 className="stage-title">Your 3D Studio</h1>
          <p className="stage-description">
            Explore your furniture in the room and adjust placement as needed.
          </p>
        </div>

        <div className="studio-layout">
          {/* Left Panel - Analysis Info */}
          <div className="info-panel slide-in">
            {roomAnalysis && (
              <div className="info-card">
                <div className="card-header">
                  <div className="success-badge">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M16.667 5L7.5 14.167L3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Room Analyzed
                  </div>
                </div>
                
                <div className="info-section">
                  <h3 className="section-title">Room Details</h3>
                  <div className="info-grid">
                    <div className="info-item">
                      <span className="info-label">Style</span>
                      <span className="info-value">{roomAnalysis.style}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Shape</span>
                      <span className="info-value">{roomAnalysis.roomShape || 'Rectangular'}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Lighting</span>
                      <span className="info-value">{roomAnalysis.lighting}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Floor</span>
                      <span className="info-value">{roomAnalysis.floorType}</span>
                    </div>
                  </div>
                </div>

                {roomAnalysis.palette && roomAnalysis.palette.length > 0 && (
                  <div className="info-section">
                    <h3 className="section-title">Color Palette</h3>
                    <div className="palette-colors">
                      {roomAnalysis.palette.map((color, i) => (
                        <div
                          key={i}
                          className="color-swatch"
                          style={{ background: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {furnitureList.length > 0 && (
              <div className="info-card">
                <div className="card-header">
                  <h3 className="section-title">Furniture ({furnitureList.length})</h3>
                </div>
                
                <div className="furniture-list">
                  {furnitureList.map((furniture, index) => (
                    <div key={furniture.id} className="furniture-list-item">
                      <div className="furniture-icon">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <rect x="4" y="6" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                        </svg>
                      </div>
                      <div className="furniture-info">
                        <span className="furniture-name">{furniture.analysis.selectedModel}</span>
                        <span className="furniture-details">
                          {furniture.analysis.width}m × {furniture.analysis.height}m
                          {furniture.placement.scale && furniture.placement.scale !== 1 && (
                            <span className="scale-indicator"> • {furniture.placement.scale.toFixed(1)}x</span>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Center - 3D Viewer */}
          <div className="viewer-container scale-in">
            <RoomViewer 
              roomData={roomAnalysis}
              furnitureList={furnitureList}
              onFurnitureUpdate={handleFurnitureUpdate}
            />
          </div>
        </div>

        <div className="voice-command-wrapper">
          <VoiceCommandButton
            onCommand={handleVoiceCommand}
            disabled={furnitureList.length === 0}
          />
        </div>

        <div className="action-bar">
          <button className="secondary-button" onClick={onReset}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M7 4L3 8L7 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 8H13C15.2091 8 17 9.79086 17 12C17 14.2091 15.2091 16 13 16H11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Start Over
          </button>
          
          <button className="primary-button">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 4V16M4 10H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Export Scene
          </button>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
