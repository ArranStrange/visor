import React from "react";
import CreatorNotes from "@/components/content/CreatorNotes";

interface Creator {
  id: string;
  username: string;
  avatar?: string;
}

interface PresetCreatorNotesProps {
  notes?: string;
  creator?: Creator;
}

const PresetCreatorNotes: React.FC<PresetCreatorNotesProps> = ({
  notes,
  creator,
}) => (
  <CreatorNotes notes={notes} creator={creator} />
);

export default PresetCreatorNotes;
