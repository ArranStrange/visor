import React from "react";
import CreatorNotes from "@/components/content/CreatorNotes";

interface Creator {
  id: string;
  username: string;
  avatar?: string;
}

interface FilmSimCreatorNotesProps {
  notes?: string;
  creator?: Creator;
}

const FilmSimCreatorNotes: React.FC<FilmSimCreatorNotesProps> = ({
  notes,
  creator,
}) => (
  <CreatorNotes notes={notes} creator={creator} />
);

export default FilmSimCreatorNotes;
