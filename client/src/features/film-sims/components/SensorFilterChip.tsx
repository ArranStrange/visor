import React from "react";
import { Chip, Tooltip } from "@mui/material";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import { useNavigate } from "react-router-dom";
import { getSensorByLabel } from "@/features/film-sims/utils/fujifilmSensors";

interface SensorFilterChipProps {
  sensor: string;
}

const SensorFilterChip: React.FC<SensorFilterChipProps> = ({ sensor }) => {
  const navigate = useNavigate();
  const info = getSensorByLabel(sensor);

  return (
    <Tooltip
      title={
        info
          ? `Works on: ${info.cameras.join(", ")} — click to see all ${sensor} film sims`
          : `See all ${sensor} film sims`
      }
    >
      {/* Same quiet outline as the tags beside it; the sensor reads as text. */}
      <Chip
        label={sensor}
        variant="outlined"
        icon={<CameraAltOutlinedIcon />}
        sx={{ color: "text.secondary", borderColor: "divider" }}
        clickable
        onClick={() => navigate(`/search?sensor=${encodeURIComponent(sensor)}`)}
      />
    </Tooltip>
  );
};

export default SensorFilterChip;
