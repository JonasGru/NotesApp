// import Icon from 'react-native-vector-icons/Ionicons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { getBadgeColors, getLuminance, hexToRgba } from '../components/colorUtils';
import { Category, Note } from '../types';

interface Props {
  categories: Category[];
  onOpenManager: () => void;
  onSelectCategory?: (id: string | null) => void;
  selectedCategoryId?: string | null;
  notes?: Note[];
  recycleBinCount?: number;
  recycleBinActive?: boolean;
  onToggleRecycleBin?: () => void;
  fontSize?: number;
}

const CategoriesBar: React.FC<Props> = ({
  categories,
  onOpenManager,
  onSelectCategory,
  selectedCategoryId = null,
  notes = [],
  recycleBinCount = 0,
  recycleBinActive = false,
  onToggleRecycleBin,
  fontSize = 16,
}) => {
  const baseFontSize = Math.max(12, fontSize - 2);
  const chipHeight = Math.max(22, baseFontSize + 4);
  const badgeSize = Math.max(20, baseFontSize + 6);
  const getSafeColor = (hex: string | undefined) => {
    if (!hex) return '#f0f0f0';
    const normalized = hex.trim();
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) {
      return normalized;
    }
    return '#f0f0f0';
  };
  return (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 4, alignContent: 'flex-start', alignItems: 'flex-start' }}>
    {/* precompute counts by category for performance */}
    {(() => {
      const counts = new Map<string, number>();
      (notes || []).forEach((n: Note) => {
        if (!n || !n.categoryId) return;
        counts.set(n.categoryId, (counts.get(n.categoryId) || 0) + 1);
      });

      return categories.map(cat => {
        const isSelected = selectedCategoryId === cat.id;
        const faded = selectedCategoryId !== null && !isSelected;
        // Keep content fully opaque; fading caused intermittent text visibility issues on some devices.
        const contentOpacity = 1;
        const label = (cat.name || '').trim() || 'Untitled';
        const bg = getSafeColor(cat.color);
        const bgDisplay = faded ? hexToRgba(bg, 0.7) : bg;
        const count = counts.get(cat.id) || 0;
        const badge = getBadgeColors(bg);
        const categoryFontSize = baseFontSize;
        const badgeHeight = Math.max(20, categoryFontSize + 6);
        const badgePadX = Math.max(6, categoryFontSize * 0.35);
        const badgeRadius = badgeHeight / 2;
        // Build a solid badge fill derived from the category color to avoid hollow centers.
        const lum = getLuminance(bg);
        // Use a stronger fill so the badge never looks hollow.
        const baseBadgeBg = hexToRgba(bg, lum > 0.6 ? 1 : 0.88);
        // Use a darker, sturdier outline so the badge edge stays visible at all sizes.
        const baseBadgeBorder = 'rgba(15, 23, 42, 0.7)';
        // When faded, keep the hue but still visibly colored (lighter than base).
        const fadedBg = hexToRgba(bg, lum > 0.6 ? 0.75 : 0.65);
        const fadedBorder = 'rgba(15, 23, 42, 0.5)';
        const badgeBackground = faded ? fadedBg : baseBadgeBg;
        const badgeBorder = faded ? fadedBorder : baseBadgeBorder;
        const badgeTextColor = lum < 0.35 ? '#fff' : '#111';
        return (
          <TouchableOpacity
            key={`${cat.id}-${label}-${baseFontSize}-${chipHeight}`}
            activeOpacity={0.85}
            onPress={() => {
              if (isSelected) onSelectCategory?.(null);
              else onSelectCategory?.(cat.id);
            }}
            style={{
              margin: 2,
              backgroundColor: bgDisplay,
              borderRadius: 20,
              borderWidth: 2,
              borderColor: isSelected ? '#333' : 'transparent',
              paddingHorizontal: 10,
              paddingVertical: Math.max(6, (chipHeight - categoryFontSize) / 2),
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                style={{
                  color: '#0f172a',
                  fontWeight: '600',
                  opacity: contentOpacity,
                  fontSize: categoryFontSize,
                }}
                allowFontScaling={false}
              >
                {label}
              </Text>
              {count > 0 && (
                <View
                  style={{
                    backgroundColor: badgeBackground,
                    borderColor: badgeBorder,
                    borderWidth: 1,
                    height: badgeHeight,
                    minWidth: badgeHeight,
                    paddingHorizontal: badgePadX,
                    borderRadius: badgeRadius,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: 6,
                    shadowColor: '#000',
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 2,
                    opacity: contentOpacity,
                  }}
                >
                  <Text
                    style={{
                      color: badgeTextColor,
                      fontSize: Math.max(10, categoryFontSize - 2),
                      fontWeight: '700',
                    }}
                    allowFontScaling={false}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      });
    })()}
    {
      // Manage button
    }
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onOpenManager}
      style={{
        margin: 2,
        backgroundColor: '#ddd',
        borderRadius: 20,
        borderWidth: 2,
        borderColor: 'transparent',
        opacity: selectedCategoryId ? 0.6 : 1,
        paddingHorizontal: 10,
        paddingVertical: Math.max(6, (chipHeight - baseFontSize) / 2),
        alignItems: 'center',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialCommunityIcons
          name="plus"
          size={Math.max(14, baseFontSize - 2)}
          color="#1f2937"
          style={{ marginRight: 6 }}
        />
        <Text allowFontScaling={false} style={{ color: '#1f2937', fontSize: baseFontSize, fontWeight: '600' }}>
          Manage
        </Text>
      </View>
    </TouchableOpacity>
    {onToggleRecycleBin && (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onToggleRecycleBin}
        style={{
          margin: 2,
          borderRadius: 20,
          borderWidth: 2,
          borderColor: recycleBinActive ? '#0f172a' : '#cbd5e1',
          backgroundColor: recycleBinActive ? '#e2e8f0' : 'transparent',
          paddingHorizontal: 10,
          paddingVertical: Math.max(6, (chipHeight - (fontSize - 1)) / 2),
          alignItems: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={Math.max(14, fontSize - 2)}
            color={recycleBinActive ? '#0f172a' : '#1f2937'}
            style={{ marginRight: 6 }}
          />
          <Text style={{ color: '#0f172a', fontSize: fontSize - 1 }} allowFontScaling={false}>
            Recycle bin{recycleBinCount ? ` (${recycleBinCount})` : ''}
          </Text>
        </View>
      </TouchableOpacity>
    )}
  </View>
);};

export default CategoriesBar;
