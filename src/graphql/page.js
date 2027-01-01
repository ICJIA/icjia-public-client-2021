/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_PAGES_QUERY = gql`
  query allPages {
    pages {
      id: documentId
      title
      created_at: createdAt
      updated_at: updatedAt
      slug
      summary
      category
      hideTitle
      body
      published_at: publishedAt
      tags {
        title
        slug
      }
      clickthrough {
        title
        teaser
        icon
        url
        datePosted
      }
      splash {
        name
        caption
        alternativeText
        url
        formats
      }
    }
  }
`;

const GET_SINGLE_PAGE_QUERY = gql`
  query page($slug: String!) {
    pages(filters: { slug: { eq: $slug } }) {
      id: documentId
      title
      hideTitle
      created_at: createdAt
      updated_at: updatedAt
      slug
      summary
      category
      showTOC
      body
      published_at: publishedAt
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      attachmentLabel
      tags {
        title
        slug
      }
      clickthrough {
        id
        title
        teaser
        icon
        url
      }
      splash {
        name
        caption
        alternativeText
        url
        formats
      }
    }
  }
`;

export { GET_ALL_PAGES_QUERY, GET_SINGLE_PAGE_QUERY };
