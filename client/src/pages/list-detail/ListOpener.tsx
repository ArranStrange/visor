import React from "react";
import DetailOpener from "@/components/content/DetailOpener";
import {
  ListCrossfade,
  ListPhotoStrip,
} from "@/features/lists/components/ListFilmstrip";
import { STRIP_MAX, useListSlide } from "@/features/lists/hooks/useListFilmstrip";
import { pluralize } from "@/utils/pluralize";

interface ListOpenerProps {
  name: string;
  photos: string[];
  owner?: { id: string; username: string; avatar?: string | null };
}

/**
 * The top of a list's page, the same filmstrip cover as on the home page:
 * one photo edge to edge, crossfading through the list, with a contact
 * strip above the title to jump between them.
 */
const ListOpener: React.FC<ListOpenerProps> = ({ name, photos, owner }) => {
  const strip = photos.slice(0, STRIP_MAX);
  const { slide, setSlide, reduce } = useListSlide(strip.length);

  return (
    <DetailOpener
      kicker={`A list · ${pluralize(photos.length, "photo")}`}
      title={name}
      creator={
        owner
          ? {
              id: owner.id,
              username: owner.username,
              avatar: owner.avatar ?? undefined,
            }
          : undefined
      }
      media={
        <ListCrossfade
          photos={strip}
          slide={slide}
          reduce={reduce}
          label={name}
        />
      }
      above={
        <ListPhotoStrip photos={strip} slide={slide} onSelect={setSlide} />
      }
    />
  );
};

export default ListOpener;
