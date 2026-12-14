import { FormControlLabel, Switch, Typography, Box } from "@mui/material";

interface VisibilitySwitchProps {
  /** true: published, visible to everyone. false: a draft only you see. */
  visible: boolean;
  onChange: (visible: boolean) => void;
}

/** Publishes a draft, or takes a published recipe back to draft. */
export default function VisibilitySwitch({ visible, onChange }: VisibilitySwitchProps) {
  return (
    <Box>
      <FormControlLabel
        control={
          <Switch
            checked={visible}
            onChange={(event) => onChange(event.target.checked)}
            inputProps={{ "aria-describedby": "visibility-help" }}
          />
        }
        label="Visible to everyone"
      />
      <Typography id="visibility-help" variant="body2" color="text.secondary">
        {visible
          ? "Turn off to take it back to a draft only you can see."
          : "It's a draft: only you can see it. Turn on to publish."}
      </Typography>
    </Box>
  );
}
